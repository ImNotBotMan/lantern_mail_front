import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import type { IncomingLetterView, LetterResponse } from '../../api/types'
import i18n from '../../shared/i18n'
import { formatNearDate } from '../../shared/i18n/formatDate'
import {
  envelope,
  friend,
  incomingLetter,
  letter,
  me,
  readIncomingLetter,
  sealedLetter,
  transitLetter,
  winterStamp,
} from '../../test/msw/handlers'
import { server } from '../../test/msw/server'
import { renderAt } from '../../test/render'
import { signInForTest } from '../../test/session'

const label = (key: string, options = {}) => i18n.t(key, { ns: 'desk', ...options })

const HOUR = 60 * 60 * 1000
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR + 60_000).toISOString()

function deskServer(inbox: IncomingLetterView[], sent: LetterResponse[]) {
  server.use(
    http.get('*/api/letters/inbox', () => HttpResponse.json(inbox)),
    http.get('*/api/letters/sent', () => HttpResponse.json(sent)),
  )
}

async function renderDesk(path = '/') {
  await signInForTest()
  const router = renderAt(path)
  await screen.findByRole('heading', { name: label('title') })
  return router
}

const zone = (key: string) => screen.findByRole('region', { name: label(key) })

describe('стол', () => {
  it('летящее ко мне показывает без времени прилёта, своё — с отсчётом', async () => {
    const deliverAt = inHours(11)
    deskServer([envelope], [{ ...transitLetter, deliver_at: deliverAt }])
    await renderDesk()

    const links = within(await zone('flying.title')).getAllByRole('link')
    expect(links).toHaveLength(2)

    expect(links[0]).toHaveTextContent(label('from', { username: 'boris' }))
    expect(links[0]).toHaveTextContent(label('flying.surprise'))

    expect(links[1]).toHaveTextContent(label('to', { username: 'anna' }))
    expect(links[1]).toHaveTextContent('11')
    expect(links[1]).toHaveTextContent(formatNearDate(deliverAt, i18n.language, Date.now(), true))
  })

  it('письмо себе из обоих списков — один конверт, видимый в обоих фильтрах', async () => {
    const toSelf = { ...transitLetter, recipient_username: me.username, deliver_at: inHours(1) }
    deskServer([{ ...envelope, id: toSelf.id, sender_username: me.username }], [toSelf])
    await renderDesk()

    const flying = within(await zone('flying.title'))
    expect(flying.getAllByRole('link')).toHaveLength(1)
    expect(flying.getByText(label('toSelf'))).toBeInTheDocument()

    for (const filter of ['incoming', 'outgoing']) {
      await userEvent.click(
        screen.getByRole('button', { name: new RegExp(label(`filter.${filter}`)) }),
      )
      expect(within(await zone('flying.title')).getAllByRole('link')).toHaveLength(1)
    }
  })

  it('в стопке только непрочитанное, и письмо открывается', async () => {
    deskServer([readIncomingLetter, incomingLetter], [])
    await renderDesk()

    const arrived = within(await zone('arrived.title'))
    expect(arrived.getByText(label('arrived.unread', { count: 1 }))).toBeInTheDocument()
    expect(arrived.getByRole('link')).toHaveAttribute('href', `/letters/${incomingLetter.id}`)
  })

  it('на пришедшем письме видна картинка марки', async () => {
    server.use(
      http.get('*/api/stamps', () =>
        HttpResponse.json([{ ...winterStamp, image_url: 'https://cdn.test/winter.webp' }]),
      ),
    )
    const wrapper = { ...incomingLetter.wrapper, stamp_id: winterStamp.id }
    deskServer([{ ...incomingLetter, wrapper }], [])
    await renderDesk()

    const name = i18n.language === 'en' ? winterStamp.name_en : winterStamp.name_ru
    expect(await screen.findByRole('img', { name })).toHaveAttribute(
      'src',
      'https://cdn.test/winter.webp',
    )
  })

  it('черновик ведёт в редактор, запечатанное — на экран письма', async () => {
    deskServer([], [letter, sealedLetter])
    await renderDesk()

    const drafts = within(await zone('drafts.title'))
    expect(drafts.getByRole('link', { name: new RegExp(label('drafts.sealed')) })).toHaveAttribute(
      'href',
      `/letters/${sealedLetter.id}`,
    )
    expect(
      drafts.getAllByRole('link').some((link) => {
        return link.getAttribute('href') === `/letters/${letter.id}/edit`
      }),
    ).toBe(true)
  })

  it('фильтр прячет лишние зоны и живёт в адресе', async () => {
    deskServer([incomingLetter, envelope], [letter])
    const router = await renderDesk('/?show=delivered')

    expect(await zone('arrived.title')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: label('flying.title') })).toBeNull()

    await userEvent.click(
      screen.getByRole('button', { name: new RegExp(label('filter.incoming')) }),
    )

    expect(router.state.location.search).toBe('?show=incoming')
    expect(await zone('flying.title')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: label('arrived.title') })).toBeNull()
    expect(await zone('drafts.title')).toBeInTheDocument()
  })

  it('без новых писем говорит, сколько ещё в пути', async () => {
    deskServer([envelope], [])
    await renderDesk()

    expect(await screen.findByText(label('arrived.quietFlying', { count: 1 }))).toBeInTheDocument()
  })

  it('пустой стол зовёт написать себе, а поиск открывает «Друзей» с именем', async () => {
    deskServer([], [])
    server.use(http.get('*/api/friends', () => HttpResponse.json([])))
    const router = await renderDesk()

    expect(await screen.findByRole('link', { name: label('empty.write') })).toHaveAttribute(
      'href',
      '/letters/new',
    )

    await userEvent.type(await screen.findByRole('searchbox'), '@anna{Enter}')

    await waitFor(() => expect(router.state.location.pathname).toBe('/friends'))
    expect(router.state.location.search).toBe('')
    expect(await screen.findByDisplayValue('anna')).toBeInTheDocument()
  })

  it('пустой стол с друзьями поиск не показывает', async () => {
    deskServer([], [])
    server.use(http.get('*/api/friends', () => HttpResponse.json([friend])))
    await renderDesk()

    expect(await screen.findByText(label('empty.title'))).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('ошибка одного списка закрывает стол целиком и повторяется', async () => {
    let attempts = 0
    server.use(
      http.get('*/api/letters/inbox', () => {
        attempts += 1
        return attempts === 1 ? HttpResponse.error() : HttpResponse.json([envelope])
      }),
    )
    await renderDesk()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      i18n.t('network_error', { ns: 'errors' }),
    )
    expect(screen.queryByRole('region', { name: label('drafts.title') })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: i18n.t('actions.retry') }))
    expect(await zone('flying.title')).toBeInTheDocument()
  })
})
