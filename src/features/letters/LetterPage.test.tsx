import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import type { AnyLetter } from '../../api/types'
import i18n from '../../shared/i18n'
import { formatDate } from '../../shared/i18n/formatDate'
import {
  envelope,
  incomingLetter,
  me,
  readIncomingLetter,
  sealedLetter,
  transitLetter,
  winterStamp,
} from '../../test/msw/handlers'
import { server } from '../../test/msw/server'
import { renderAt } from '../../test/render'
import { signInForTest } from '../../test/session'
import { t } from '../../test/i18n'
import { stampName } from './stampName'

const label = (key: string) => t(key, 'letters')

/** Сервер отдаёт одно письмо: форма ответа — та, что задана фикстурой. */
function singleLetterServer(letter: AnyLetter) {
  server.use(
    http.get('*/api/letters/sent', () => HttpResponse.json([])),
    http.get('*/api/letters/:id', ({ params }) =>
      String(params.id) === letter.id
        ? HttpResponse.json(letter)
        : HttpResponse.json({ error: 'not_found', message: 'Not found' }, { status: 404 }),
    ),
  )
}

async function renderLetter(id: string): Promise<void> {
  await signInForTest()
  renderAt(`/letters/${id}`)
  await screen.findByRole('heading', { name: label('letter.title') })
}

/** Содержимое письма ищем внутри самой статьи, а не в шапке приложения. */
async function findLetterArticle() {
  return within(await screen.findByRole('article'))
}

/**
 * Сервер, который запоминает прочтения: доставленное письмо после `POST /read` приходит
 * уже прочитанным, как на бэкенде.
 */
function readTrackingServer(letter: AnyLetter, afterRead: AnyLetter | null) {
  const reads: string[] = []
  let current = letter

  server.use(
    http.get('*/api/letters/sent', () => HttpResponse.json([])),
    http.get('*/api/letters/:id', ({ params }) =>
      String(params.id) === letter.id
        ? HttpResponse.json(current)
        : HttpResponse.json({ error: 'not_found', message: 'Not found' }, { status: 404 }),
    ),
    http.post('*/api/letters/:id/read', ({ params }) => {
      reads.push(String(params.id))
      if (afterRead) current = afterRead
      return HttpResponse.json(current)
    }),
  )

  return reads
}

describe('экран письма', () => {
  it('показывает письмо отправителя целиком: текст, моменты и действия', async () => {
    singleLetterServer(transitLetter)
    await renderLetter(transitLetter.id)

    const letter = await findLetterArticle()
    expect(letter.getByText('Привет')).toBeInTheDocument()
    expect(letter.getByText(label('status.in_transit'))).toBeInTheDocument()
    expect(letter.getByText(new RegExp(label('when.sent')))).toBeInTheDocument()
    expect(letter.getByText(new RegExp(label('when.deliver')))).toBeInTheDocument()
    // Письмо в пути не редактируется и не отправляется повторно — действий нет вообще.
    expect(screen.queryByRole('button', { name: label('editor.send') })).toBeNull()
    expect(screen.queryByRole('link', { name: label('editor.edit') })).toBeNull()
  })

  it('конверт в пути показывает отправителя и день прилёта, но не текст и не время', async () => {
    singleLetterServer(envelope)
    await renderLetter(envelope.id)

    const letter = await findLetterArticle()
    expect(
      letter.getByText(
        i18n.t('letter.from', { ns: 'letters', username: envelope.sender_username }),
      ),
    ).toBeInTheDocument()
    expect(letter.getByText(label('status.in_transit'))).toBeInTheDocument()
    expect(letter.getByText(label('letter.inTransitHint'))).toBeInTheDocument()
    expect(letter.queryByText('Привет')).toBeNull()
    const date = letter.getByText(new RegExp(label('when.deliver')))
    expect(date).toHaveTextContent(formatDate('2026-01-10T00:00', i18n.language))
  })

  it.each([
    ['получателю', incomingLetter],
    ['отправителю', { ...transitLetter, status: 'read' as const }],
  ])('история письма после доставки видна %s', async (_who, base) => {
    const event = {
      code: 'fog',
      name_ru: 'Туман',
      name_en: 'Fog',
      story_ru: 'Летело сквозь туман.',
      story_en: 'It flew through the fog.',
    }
    const told = { ...base, world_event: event }
    singleLetterServer(told)
    await renderLetter(told.id)

    const letter = await findLetterArticle()
    expect(
      letter.getByText(i18n.language === 'en' ? event.story_en : event.story_ru),
    ).toBeInTheDocument()
  })

  it('доставленное письмо показывает получателю текст и дату доставки', async () => {
    singleLetterServer(incomingLetter)
    await renderLetter(incomingLetter.id)

    const letter = await findLetterArticle()
    expect(letter.getByText('Привет')).toBeInTheDocument()
    // Слово статуса и подпись даты совпадают — проверяем сам момент доставки.
    expect(
      letter.getByText(formatDate(incomingLetter.delivered_at, i18n.language)),
    ).toBeInTheDocument()
  })

  it('отсутствующее письмо объясняет 404 и предлагает списки', async () => {
    singleLetterServer(transitLetter)
    await renderLetter('missing-id')

    const main = within(screen.getByRole('main'))
    expect(main.getByText(label('letter.missing'))).toBeInTheDocument()
    expect(main.getByRole('link', { name: label('inbox.title') })).toBeInTheDocument()
    expect(main.getByRole('link', { name: label('sent.title') })).toBeInTheDocument()
  })

  it('409 при отправке показывает ошибку и оставляет письмо на месте', async () => {
    server.use(
      http.get('*/api/letters/:id', () => HttpResponse.json(sealedLetter)),
      http.post('*/api/letters/:id/send', () =>
        HttpResponse.json({ error: 'not_friends', message: 'Not a friend' }, { status: 409 }),
      ),
    )
    await renderLetter(sealedLetter.id)

    await userEvent.click(await screen.findByRole('button', { name: label('editor.send') }))
    await userEvent.click(screen.getByRole('button', { name: label('editor.sendConfirmYes') }))

    expect(await screen.findByText(t('not_friends', 'errors'))).toBeInTheDocument()
    const letter = within(screen.getByRole('article'))
    expect(
      letter.getByText(
        formatDate(sealedLetter.sealed_at ?? sealedLetter.created_at, i18n.language),
      ),
    ).toBeInTheDocument()
  })

  it('доставленное письмо становится прочитанным при открытии — ровно один запрос', async () => {
    const reads = readTrackingServer(incomingLetter, readIncomingLetter)
    await renderLetter(incomingLetter.id)

    const letter = await findLetterArticle()
    // Дата прочтения приходит только в ответе на `read` — по ней видно, что письмо обновилось.
    expect(
      await letter.findByText(
        formatDate(readIncomingLetter.read_at ?? incomingLetter.delivered_at, i18n.language),
      ),
    ).toBeInTheDocument()
    expect(reads).toEqual([incomingLetter.id])
  })

  it('уже прочитанное письмо запрос прочтения не повторяет', async () => {
    const reads = readTrackingServer(readIncomingLetter, null)
    await renderLetter(readIncomingLetter.id)

    const letter = await findLetterArticle()
    expect(letter.getByText('Привет')).toBeInTheDocument()
    expect(reads).toEqual([])
  })

  it('письмо себе становится прочитанным при открытии, хотя приходит в форме отправителя', async () => {
    const toSelf: AnyLetter = {
      ...transitLetter,
      status: 'delivered',
      recipient_username: me.username,
    }
    const reads = readTrackingServer(toSelf, {
      ...toSelf,
      status: 'read',
      read_at: '2026-01-11T12:00:00Z',
    })
    await renderLetter(toSelf.id)

    const letter = await findLetterArticle()
    expect(
      await letter.findByText(formatDate('2026-01-11T12:00:00Z', i18n.language)),
    ).toBeInTheDocument()
    expect(reads).toEqual([toSelf.id])
  })

  it('своё письмо другу при открытии прочитанным не отмечается', async () => {
    const reads = readTrackingServer({ ...transitLetter, status: 'delivered' }, null)
    await renderLetter(transitLetter.id)

    await findLetterArticle()
    expect(reads).toEqual([])
  })

  it('конверт в пути не читается', async () => {
    const reads = readTrackingServer(envelope, null)
    await renderLetter(envelope.id)
    const letter = await findLetterArticle()
    expect(letter.getByText(label('letter.inTransitHint'))).toBeInTheDocument()
    expect(reads).toEqual([])
  })
})

describe('марка на письме', () => {
  /** Письмо с маркой id 1 («Первая зимняя») и без марок печатей/открыток. */
  const stamped = (base: AnyLetter): AnyLetter => ({
    ...base,
    wrapper: { postcard_id: null, seal_id: null, stamp_id: winterStamp.id },
  })

  it('доставленное письмо показывает марку, она открывается крупным планом', async () => {
    singleLetterServer(stamped(incomingLetter))
    await renderLetter(incomingLetter.id)

    const letter = await findLetterArticle()
    const mark = await letter.findByRole('button', {
      name: i18n.t('letter.stampOf', {
        ns: 'letters',
        name: stampName(winterStamp, i18n.language),
      }),
    })
    expect(letter.getByText(stampName(winterStamp, i18n.language))).toBeInTheDocument()
    // Остаток коллекции к уже наклеенной марке не относится.
    expect(
      letter.queryByText(i18n.t('seal.left', { ns: 'letters', count: winterStamp.quantity })),
    ).toBeNull()

    await userEvent.click(mark)
    const closeUp = await screen.findByRole('dialog', {
      name: stampName(winterStamp, i18n.language),
    })
    expect(within(closeUp).queryByText(winterStamp.description)).toBeNull()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mark).toHaveFocus()
  })

  it('отправитель видит на своём письме марку, которую клеил', async () => {
    singleLetterServer(stamped(transitLetter))
    await renderLetter(transitLetter.id)

    const letter = await findLetterArticle()
    expect(await letter.findByText(stampName(winterStamp, i18n.language))).toBeInTheDocument()
  })

  it('конверт в пути марку не показывает, даже если она в ответе', async () => {
    singleLetterServer(stamped(envelope))
    await renderLetter(envelope.id)

    const letter = await findLetterArticle()
    await letter.findByText(i18n.t('letter.from', { ns: 'letters', username: 'boris' }))
    expect(screen.queryByRole('button', { name: label('letter.stamp') })).toBeNull()
    expect(letter.queryByText(stampName(winterStamp, i18n.language))).toBeNull()
  })

  it('неизвестный каталогу id — заглушка без названия и без крупного плана', async () => {
    singleLetterServer({
      ...incomingLetter,
      wrapper: { postcard_id: null, seal_id: null, stamp_id: 999 },
    })
    await renderLetter(incomingLetter.id)

    const letter = await findLetterArticle()
    // Вид в каталоге не найден: карточку собрать не из чего — только заглушка.
    expect(await letter.findByRole('img', { name: label('letter.stamp') })).toBeInTheDocument()
    expect(letter.queryByRole('button')).toBeNull()
    expect(letter.queryByText(stampName(winterStamp, i18n.language))).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
