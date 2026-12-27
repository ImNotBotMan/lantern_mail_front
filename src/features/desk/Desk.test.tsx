import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'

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
import { layOutDesk } from './deskLetters'

const label = (key: string, options = {}) => i18n.t(key, { ns: 'desk', ...options })

const HOUR = 60 * 60 * 1000
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR + 60_000).toISOString()

function deskServer(inbox: IncomingLetterView[], sent: LetterResponse[]) {
  server.use(
    http.get('*/api/letters/inbox', () => HttpResponse.json(inbox)),
    http.get('*/api/letters/sent', () => HttpResponse.json(sent)),
  )
}

async function renderDesk() {
  await signInForTest()
  const router = renderAt('/')
  await screen.findByRole('heading', { name: label('title') })
  return router
}

const zone = (key: string) => screen.findByRole('region', { name: label(key) })

describe('стол', () => {
  it('летящее ко мне показывает день прилёта без времени, своё — с отсчётом', async () => {
    const deliverAt = inHours(11)
    deskServer(
      [{ ...envelope, deliver_on: '2031-05-20' }],
      [{ ...transitLetter, deliver_at: deliverAt }],
    )
    await renderDesk()

    const links = within(await zone('flying.title')).getAllByRole('link')
    expect(links).toHaveLength(2)

    expect(links[0]).toHaveTextContent(label('from', { username: 'boris' }))
    const day = formatNearDate('2031-05-20T00:00', i18n.language, Date.now())
    expect(links[0]).toHaveTextContent(label('flying.day', { when: day }))
    expect(links[0]).not.toHaveTextContent(/\d:\d\d/)

    expect(links[1]).toHaveTextContent(label('to', { username: 'anna' }))
    expect(links[1]).toHaveTextContent('11')
    expect(links[1]).toHaveTextContent(formatNearDate(deliverAt, i18n.language, Date.now(), true))
  })

  it('письмо себе из обоих списков — один конверт', async () => {
    const toSelf = { ...transitLetter, recipient_username: me.username, deliver_at: inHours(1) }
    deskServer([{ ...envelope, id: toSelf.id, sender_username: me.username }], [toSelf])
    await renderDesk()

    const flying = within(await zone('flying.title'))
    expect(flying.getAllByRole('link')).toHaveLength(1)
    expect(flying.getByText(label('toSelf'))).toBeInTheDocument()
    // Автор письма себе — получатель: точного времени он не видит.
    expect(flying.getByRole('link')).not.toHaveTextContent(/\d:\d\d/)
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

  it('без новых писем говорит, сколько ещё в пути', async () => {
    deskServer([envelope], [])
    await renderDesk()

    expect(await screen.findByText(label('arrived.quietFlying', { count: 1 }))).toBeInTheDocument()
  })

  it('пустой стол зовёт написать себе, а поиск открывает поиск друзей с именем', async () => {
    deskServer([], [])
    server.use(http.get('*/api/friends', () => HttpResponse.json([])))
    const router = await renderDesk()

    expect(await screen.findByRole('link', { name: label('empty.write') })).toHaveAttribute(
      'href',
      '/letters/new',
    )

    await userEvent.type(await screen.findByRole('searchbox'), '@anna{Enter}')

    await waitFor(() => expect(router.state.location.pathname).toBe('/profile/search'))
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

describe('прибытие письма', () => {
  const landed = { ...incomingLetter, id: envelope.id }
  const ghosts = () => document.querySelectorAll('[aria-hidden="true"][inert]')
  /** Возврат на вкладку перезапрашивает оба списка — как событие шины о доставке. */
  const refetch = () => window.dispatchEvent(new Event('visibilitychange'))

  /** В jsdom анимаций нет: подставляем те, что заканчиваются по команде. */
  function stubAnimations() {
    const finish: (() => void)[] = []
    const animate = vi.fn(() => ({
      cancel: () => {},
      finished: new Promise<void>((resolve) => finish.push(resolve)),
    }))
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate })
    return { animate, finish: () => finish.forEach((done) => done()) }
  }
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'animate')
    vi.unstubAllGlobals()
  })

  it('конверт долетает копией, которую не видно скринридеру, и она убирается', async () => {
    const motion = stubAnimations()
    deskServer([envelope], [])
    await renderDesk()
    await zone('flying.title')
    expect(motion.animate).not.toHaveBeenCalled()

    deskServer([landed], [])
    refetch()

    const arrived = within(await zone('arrived.title'))
    expect(await arrived.findByRole('link')).toHaveAttribute('href', `/letters/${landed.id}`)
    expect(ghosts().length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /boris/ })).toHaveLength(1)

    motion.finish()
    await waitFor(() => expect(ghosts()).toHaveLength(0))
  })

  it('при «уменьшить движение» письмо просто меняет место', async () => {
    const motion = stubAnimations()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduced-motion'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    deskServer([envelope], [])
    await renderDesk()
    await zone('flying.title')

    deskServer([landed], [])
    refetch()

    expect(await within(await zone('arrived.title')).findByRole('link')).toBeInTheDocument()
    expect(motion.animate).not.toHaveBeenCalled()
  })

  it('письмо себе не раздваивается и не пропадает, пока обновился только один список', () => {
    const flying = { ...transitLetter, recipient_username: me.username }
    const delivered: LetterResponse = { ...flying, status: 'delivered' }

    const inboxFirst = layOutDesk([{ ...incomingLetter, id: flying.id }], [flying])
    expect([inboxFirst.arrived.length, inboxFirst.flying.length]).toEqual([1, 0])

    const sentFirst = layOutDesk([{ ...envelope, id: flying.id }], [delivered])
    expect([sentFirst.arrived.length, sentFirst.flying.length]).toEqual([0, 1])
  })
})
