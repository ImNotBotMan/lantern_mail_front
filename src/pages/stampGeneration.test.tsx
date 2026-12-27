import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'

import type { GenerationQuota, StampGeneration } from '../api'
import i18n from '../shared/i18n'
import { t as translate } from '../test/i18n'
import { me } from '../test/msw/handlers'
import { server } from '../test/msw/server'
import { renderAt } from '../test/render'
import { signInForTest } from '../test/session'

const t = (key: string) => translate(key, 'stamps')
const MEMORY = `lantern.stampGeneration.${me.id}`

const pending: StampGeneration = {
  id: '77777777-7777-7777-7777-777777777777',
  status: 'pending',
  title: 'Почтовый кит',
  subject: 'Кит плывёт по облакам',
  image_url: null,
  error: null,
  stamp_id: null,
  created_at: '2026-01-01T12:00:00Z',
  finished_at: null,
}
const done: StampGeneration = {
  ...pending,
  status: 'done',
  image_url: 'https://example.com/whale.webp',
}

/** Сервер генераций: каждый опрос отдаёт следующее состояние, последнее повторяется. */
function generationServer(states: StampGeneration[], quota: Partial<GenerationQuota> = {}) {
  const calls = { started: [] as unknown[], polls: 0, published: 0 }
  server.use(
    http.get('*/api/stamps/generations/quota', () =>
      HttpResponse.json({ limit: 3, remaining: 2, next_available_at: null, ...quota }),
    ),
    http.post('*/api/stamps/generations', async ({ request }) => {
      calls.started.push(await request.json())
      return HttpResponse.json(pending, { status: 202 })
    }),
    http.get(`*/api/stamps/generations/${pending.id}`, () => {
      const state = states[Math.min(calls.polls, states.length - 1)]
      calls.polls += 1
      return HttpResponse.json(state)
    }),
    http.post(`*/api/stamps/generations/${pending.id}/publish`, () => {
      calls.published += 1
      return HttpResponse.json({
        id: 9,
        name_ru: pending.title,
        name_en: pending.title,
        description: pending.subject,
        image_url: done.image_url,
        quantity: 2,
      })
    }),
  )
  return calls
}

const submit = () => screen.findByRole('button', { name: t('form.submit') })

afterEach(() => localStorage.removeItem(MEMORY))

describe('своя марка', () => {
  it('от заявки до коллекции: рисуется, готова, забрали', async () => {
    const calls = generationServer([pending, done])
    await signInForTest()
    const router = renderAt('/collection')

    await userEvent.click(await screen.findByRole('link', { name: t('collection.create') }))
    await userEvent.type(await screen.findByLabelText(t('form.title')), ` ${pending.title} `)
    await userEvent.type(screen.getByLabelText(t('form.subject')), pending.subject)
    await userEvent.click(await submit())

    expect(await screen.findByText(t('drawing.text'))).toBeInTheDocument()
    expect(calls.started).toEqual([{ title: pending.title, subject: pending.subject }])
    expect(router.state.location.pathname).toBe(`/collection/new/${pending.id}`)
    expect(localStorage.getItem(MEMORY)).toBe(pending.id)

    // Готовая марка приходит опросом, без действий человека.
    const keep = await screen.findByRole('button', { name: t('draft.keep') }, { timeout: 6000 })
    await userEvent.click(keep)

    expect(await screen.findByText(t('published.text'))).toBeInTheDocument()
    expect(calls.published).toBe(1)
    await waitFor(() => expect(localStorage.getItem(MEMORY)).toBeNull())
    expect(screen.getByRole('link', { name: t('published.collection') })).toHaveAttribute(
      'href',
      '/collection',
    )
  }, 12_000)

  it('без названия и сюжета запрос не уходит', async () => {
    const calls = generationServer([pending])
    await signInForTest()
    renderAt('/collection/new')

    await userEvent.type(await screen.findByLabelText(t('form.subject')), '  a ')
    await userEvent.click(await submit())

    expect(screen.getByText(t('form.titleRequired'))).toBeInTheDocument()
    expect(screen.getByText(t('form.subjectRequired'))).toBeInTheDocument()
    expect(calls.started).toHaveLength(0)
  })

  it('пример заполняет оба поля', async () => {
    generationServer([pending])
    await signInForTest()
    renderAt('/collection/new')

    await userEvent.click(await screen.findByRole('button', { name: t('examples.whale.title') }))

    expect(screen.getByLabelText(t('form.title'))).toHaveValue(t('examples.whale.title'))
    expect(screen.getByLabelText(t('form.subject'))).toHaveValue(t('examples.whale.subject'))
  })

  it('попытки закончились — кнопка неактивна и сказано, когда следующая', async () => {
    generationServer([pending], { remaining: 0, next_available_at: '2030-05-01T12:00:00Z' })
    await signInForTest()
    renderAt('/collection/new')

    const prefix = t('quota.next').replace('{{when}}', '')
    expect(await screen.findByText(new RegExp(prefix))).toHaveTextContent('2030')
    expect(await submit()).toBeDisabled()
  })

  it('отказ сервера показан текстом, введённое остаётся', async () => {
    generationServer([pending])
    server.use(
      http.post('*/api/stamps/generations', () =>
        HttpResponse.json({ error: 'generation_in_progress', message: 'x' }, { status: 409 }),
      ),
    )
    await signInForTest()
    renderAt('/collection/new')

    await userEvent.click(await screen.findByRole('button', { name: t('examples.owl.title') }))
    await userEvent.click(await submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      translate('generation_in_progress', 'errors'),
    )
    expect(screen.getByLabelText(t('form.title'))).toHaveValue(t('examples.owl.title'))
  })

  it('отказ модерации: причина, попытка цела, прежний текст возвращается в форму', async () => {
    generationServer([{ ...pending, status: 'rejected', error: 'content_rejected' }])
    await signInForTest()
    renderAt(`/collection/new/${pending.id}`)

    expect(await screen.findByText(t('failed.content_rejected'))).toBeInTheDocument()
    expect(screen.getByText(t('failed.free'))).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: t('failed.again') }))
    expect(await screen.findByLabelText(t('form.subject'))).toHaveValue(pending.subject)
  })

  it('к готовой марке, от которой ушли, зовёт экран «Марки»', async () => {
    generationServer([done])
    localStorage.setItem(MEMORY, pending.id)
    await signInForTest()
    renderAt('/collection')

    const text = i18n.t('unfinished.done', { ns: 'stamps', title: pending.title })
    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t('unfinished.open') })).toHaveAttribute(
      'href',
      `/collection/new/${pending.id}`,
    )
  })

  it('удалённый черновик нельзя забрать', async () => {
    generationServer([{ ...done, image_url: null }])
    await signInForTest()
    renderAt(`/collection/new/${pending.id}`)

    expect(await screen.findByText(t('draft.expired'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: t('draft.keep') })).toBeNull()
  })

  it('чужая марка — «нет такой», и память о ней стирается', async () => {
    localStorage.setItem(MEMORY, pending.id)
    server.use(
      http.get(`*/api/stamps/generations/${pending.id}`, () =>
        HttpResponse.json({ error: 'generation_not_found', message: 'x' }, { status: 404 }),
      ),
    )
    await signInForTest()
    renderAt(`/collection/new/${pending.id}`)

    expect(await screen.findByText(t('missing'))).toBeInTheDocument()
    await waitFor(() => expect(localStorage.getItem(MEMORY)).toBeNull())
  })
})
