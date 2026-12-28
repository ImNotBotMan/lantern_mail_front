import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import type { BlockedUser, ConversationCard } from '../../api/types'
import { annaChat, feedOf, friend, incomingRequest, selfChat } from '../../test/msw/handlers'
import { server } from '../../test/msw/server'
import { renderAt } from '../../test/render'
import { signInForTest } from '../../test/session'
import { t } from '../../test/i18n'

const text = (key: string) => t(key, 'blocks')
const fill = (template: string, name: string) => template.replace(/\{\{\w+\}\}/, name)
const more = (name: string) => fill(t('actions.moreAbout', 'common'), name)
const question = (name: string) => fill(text('confirm.question'), name)

const blockedBoris: BlockedUser = { username: 'boris', blocked_at: '2026-12-28T12:00:00Z' }

/** Сервер в памяти: заблокированный пропадает из друзей, заявок и поиска, чат замерзает. */
function blocksServer({
  blocked = [],
  chat = annaChat,
  fail = false,
}: { blocked?: BlockedUser[]; chat?: ConversationCard; fail?: boolean } = {}) {
  const state = { blocked: [...blocked], puts: [] as string[], deletes: [] as string[], fail }
  const has = (name: string) => state.blocked.some(({ username }) => username === name)

  server.use(
    http.get('*/api/blocks', () => HttpResponse.json(state.blocked)),
    http.put('*/api/blocks/:username', ({ params }) => {
      const username = String(params.username)
      state.puts.push(username)
      if (state.fail) return HttpResponse.error()
      state.blocked.push({ username, blocked_at: '2026-12-28T12:00:00Z' })
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete('*/api/blocks/:username', ({ params }) => {
      const username = String(params.username)
      state.deletes.push(username)
      if (state.fail) return HttpResponse.error()
      if (!has(username)) {
        return HttpResponse.json({ error: 'not_found', message: 'Not found' }, { status: 404 })
      }
      state.blocked = state.blocked.filter((entry) => entry.username !== username)
      return new HttpResponse(null, { status: 204 })
    }),
    http.get('*/api/friends', () => HttpResponse.json(has(friend.username) ? [] : [friend])),
    http.get('*/api/friends/requests/incoming', () =>
      HttpResponse.json(has(incomingRequest.sender_username) ? [] : [incomingRequest]),
    ),
    http.get('*/api/users/search', () =>
      HttpResponse.json(
        has('vera') ? [] : [{ username: 'vera', relationship: 'none', request_id: null }],
      ),
    ),
    http.get('*/api/conversations/:id/letters', () => {
      const frozen = chat.peer_username !== null && has(chat.peer_username)
      return HttpResponse.json(feedOf({ ...chat, can_write: chat.can_write && !frozen }, []))
    }),
  )
  return state
}

async function open(path: string) {
  await signInForTest()
  return renderAt(path)
}

/** «•••» → «Заблокировать»: дальше на экране вопрос. */
async function askToBlock(name: string) {
  await userEvent.click(await screen.findByRole('button', { name: more(name) }))
  await userEvent.click(screen.getByRole('button', { name: text('block') }))
  expect(screen.getByText(question(name))).toBeInTheDocument()
  expect(screen.getByText(text('confirm.consequence'))).toBeInTheDocument()
}

const confirm = () => userEvent.click(screen.getByRole('button', { name: text('block') }))

describe('блокировка', () => {
  it('друга: сначала вопрос, «Отмена» ничего не отправляет', async () => {
    const state = blocksServer()
    await open('/profile')

    await askToBlock(friend.username)
    await userEvent.click(screen.getByRole('button', { name: t('actions.cancel', 'common') }))
    expect(screen.queryByText(question(friend.username))).toBeNull()
    expect(state.puts).toEqual([])

    await askToBlock(friend.username)
    await confirm()
    expect(await screen.findByText(t('list.empty', 'friends'))).toBeInTheDocument()
    expect(state.puts).toEqual([friend.username])
  })

  it('отправителя заявки: заявка исчезает', async () => {
    const state = blocksServer()
    const name = incomingRequest.sender_username
    await open('/profile')

    await askToBlock(name)
    await confirm()
    expect(await screen.findByText(t('requests.incomingEmpty', 'friends'))).toBeInTheDocument()
    expect(state.puts).toEqual([name])
  })

  it('незнакомца из поиска: он пропадает из результатов', async () => {
    const state = blocksServer()
    await open('/profile/search')
    await userEvent.type(await screen.findByLabelText(t('search.label', 'friends')), 'vera')

    await askToBlock('vera')
    await confirm()
    expect(await screen.findByText(t('search.empty', 'friends'))).toBeInTheDocument()
    expect(state.puts).toEqual(['vera'])
  })

  it('из переписки: она замерзает, и повторно заблокировать не предлагают', async () => {
    const state = blocksServer()
    await open(`/chats/${annaChat.id}`)

    await askToBlock('anna')
    await confirm()
    expect(await screen.findByText(t('chat.frozen', 'chats'))).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: more('anna') })).toBeNull())
    expect(state.puts).toEqual(['anna'])
  })

  it('бывшего друга из замороженной переписки', async () => {
    const state = blocksServer({ chat: { ...annaChat, can_write: false } })
    await open(`/chats/${annaChat.id}`)

    await askToBlock('anna')
    await confirm()
    await waitFor(() => expect(state.puts).toEqual(['anna']))
  })

  it('в чате «Себе» блокировать некого', async () => {
    blocksServer({ chat: selfChat })
    await open(`/chats/${selfChat.id}`)

    expect(await screen.findByText(t('chat.empty', 'chats'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(Ещё|More)/ })).toBeNull()
  })

  it('не удалась: ошибка рядом с вопросом, друг остаётся', async () => {
    blocksServer({ fail: true })
    await open('/profile')

    await askToBlock(friend.username)
    await confirm()
    expect(await screen.findByRole('alert')).toHaveTextContent(t('network_error', 'errors'))
    expect(screen.getByText(question(friend.username))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: friend.username })).toBeInTheDocument()
  })
})

describe('«Заблокированные» в настройках', () => {
  const unblock = () =>
    screen.findByRole('button', { name: fill(text('list.unblockOne'), 'boris') })
  const title = () => screen.queryByRole('heading', { name: text('list.title') })

  it('разблокировка убирает человека, а пустого раздела нет', async () => {
    const state = blocksServer({ blocked: [blockedBoris] })
    await open('/profile/settings')

    await userEvent.click(await unblock())
    await waitFor(() => expect(title()).toBeNull())
    expect(state.deletes).toEqual(['boris'])
  })

  it('блокировку уже сняли в другом окне — не ошибка', async () => {
    const state = blocksServer({ blocked: [blockedBoris] })
    await open('/profile/settings')
    const button = await unblock()

    state.blocked = []
    await userEvent.click(button)
    await waitFor(() => expect(title()).toBeNull())
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('ошибка остаётся в строке', async () => {
    blocksServer({ blocked: [blockedBoris], fail: true })
    await open('/profile/settings')

    await userEvent.click(await unblock())
    expect(await screen.findByRole('alert')).toHaveTextContent(t('network_error', 'errors'))
    expect(screen.getByText('boris')).toBeInTheDocument()
  })

  it('список не загрузился — видно ошибку, а не пустоту', async () => {
    blocksServer()
    server.use(http.get('*/api/blocks', () => HttpResponse.error()))
    await open('/profile/settings')

    expect(await screen.findByRole('heading', { name: text('list.title') })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(t('network_error', 'errors'))
  })
})
