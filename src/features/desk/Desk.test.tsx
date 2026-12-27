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
  it('у летящего — только день прилёта: и ко мне, и от меня', async () => {
    deskServer(
      [{ ...envelope, deliver_on: '2031-05-20' }],
      [
        { ...transitLetter, deliver_at: null, deliver_on: '2031-05-21' },
        // Сервер до событий мира отдаёт отправителю момент — время всё равно не показываем.
        { ...transitLetter, id: 'old-server', deliver_at: '2031-05-22T12:34:00' },
      ],
    )
    await renderDesk()

    const links = within(await zone('flying.title')).getAllByRole('link')
    expect(links).toHaveLength(3)
    expect(links[0]).toHaveTextContent(label('from', { username: 'boris' }))
    expect(links[1]).toHaveTextContent(label('to', { username: 'anna' }))
    ;['20', '21', '22'].forEach((day, index) => {
      const when = formatNearDate(`2031-05-${day}T00:00`, i18n.language, Date.now())
      expect(links[index]).toHaveTextContent(label('flying.day', { when }))
      expect(links[index]).not.toHaveTextContent(/\d:\d\d/)
    })
  })

  it('письмо себе из обоих списков — один конверт', async () => {
    const toSelf = {
      ...transitLetter,
      recipient_username: me.username,
      deliver_at: '2031-05-20T12:34:00',
    }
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

describe('событие мира', () => {
  const fog = {
    code: 'fog',
    name_ru: 'Туман',
    name_en: 'Fog',
    description_ru: 'Письма летят на ощупь.',
    description_en: 'Letters are feeling their way.',
  }
  const eventServer = (respond: () => Response) =>
    server.use(http.get('*/api/world-event', respond))
  const banner = () => screen.queryByRole('region', { name: label('worldEvent') })

  it('показывает название и описание, в том числе на пустом столе', async () => {
    eventServer(() => HttpResponse.json({ event: fog }))
    deskServer([], [])
    await renderDesk()

    const english = i18n.language === 'en'
    const region = await screen.findByRole('region', { name: label('worldEvent') })
    expect(region).toHaveTextContent(english ? fog.name_en : fog.name_ru)
    expect(region).toHaveTextContent(english ? fog.description_en : fog.description_ru)
  })

  it('событие, которого клиент не знает, тоже показывает', async () => {
    eventServer(() => HttpResponse.json({ event: { ...fog, code: 'aurora' } }))
    deskServer([envelope], [])
    await renderDesk()

    const region = await screen.findByRole('region', { name: label('worldEvent') })
    expect(region.querySelector('svg path')).not.toBeNull()
  })

  it.each([
    ['в спокойный период', () => HttpResponse.json({ event: null })],
    ['при ошибке', () => HttpResponse.json({ error: 'not_found', message: '' }, { status: 404 })],
  ])('%s стол как обычно, без события', async (_case, respond) => {
    let asked = false
    eventServer(() => {
      asked = true
      return respond()
    })
    deskServer([envelope], [])
    await renderDesk()

    await zone('flying.title')
    await waitFor(() => expect(asked).toBe(true))
    expect(banner()).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
