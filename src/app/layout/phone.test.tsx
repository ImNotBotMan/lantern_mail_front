import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { envelope, friend, incomingLetter, letter } from '../../test/msw/handlers'
import { t } from '../../test/i18n'
import { server } from '../../test/msw/server'
import { renderAt } from '../../test/render'
import { signInForTest } from '../../test/session'

/** Ширина телефона: остальные медиазапросы (движение) не совпадают. */
beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})
afterEach(() => vi.unstubAllGlobals())

const backButton = () => screen.findByRole('button', { name: t('nav.back', 'common') })

describe('телефон', () => {
  it('разделы и «Написать» — в панели, язык — в настройках профиля', async () => {
    await signInForTest()
    renderAt('/profile/settings')

    const tabs = within(await screen.findByRole('navigation', { name: t('nav.label', 'common') }))
    expect(tabs.getAllByRole('link')).toHaveLength(5)
    expect(tabs.getByRole('link', { name: t('nav.profile', 'common') })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(tabs.getByRole('link', { name: t('sent.new', 'letters') })).toHaveAttribute(
      'href',
      '/letters/new',
    )
    expect(screen.getAllByRole('combobox', { name: t('language.label', 'common') })).toHaveLength(1)
  })

  it('на столе летящее идёт раньше черновиков, «Написать» одна', async () => {
    server.use(
      http.get('*/api/letters/inbox', () => HttpResponse.json([incomingLetter, envelope])),
      http.get('*/api/letters/sent', () => HttpResponse.json([letter])),
    )
    await signInForTest()
    renderAt('/')

    await screen.findByRole('region', { name: t('drafts.title', 'desk') })
    const zones = screen.getAllByRole('region').map((zone) => zone.getAttribute('aria-labelledby'))
    expect(zones).toEqual(['desk-arrived', 'desk-flying', 'desk-drafts'])
    expect(screen.getAllByRole('link', { name: t('sent.new', 'letters') })).toHaveLength(1)
  })

  it('письмо открывается с разделами внизу, «Назад» по прямой ссылке ведёт на стол', async () => {
    server.use(http.get(`*/api/letters/${envelope.id}`, () => HttpResponse.json(envelope)))
    await signInForTest()
    const router = renderAt(`/letters/${envelope.id}`)

    const back = await backButton()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    await userEvent.click(back)

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByRole('navigation')).toBeInTheDocument()
  })

  it('«Назад» возвращает туда, откуда пришли, а несохранённый текст спрашивает', async () => {
    await signInForTest()
    const router = renderAt('/profile')
    await userEvent.click(await screen.findByRole('link', { name: t('sent.new', 'letters') }))

    await userEvent.type(
      await screen.findByRole('textbox', { name: t('editor.body', 'letters') }),
      'Привет',
    )
    await userEvent.click(await backButton())
    expect(router.state.location.pathname).toBe('/letters/new')

    await userEvent.click(
      await screen.findByRole('button', { name: t('editor.unsavedLeave', 'letters') }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
  })

  it('«Написать» из открытого черновика даёт чистый лист', async () => {
    server.use(http.get(`*/api/letters/${letter.id}`, () => HttpResponse.json(letter)))
    await signInForTest()
    const router = renderAt(`/letters/${letter.id}/edit`)
    const body = { name: t('editor.body', 'letters') }
    await waitFor(() => expect(screen.getByRole('textbox', body)).toHaveValue(letter.body))

    await userEvent.click(screen.getByRole('link', { name: t('sent.new', 'letters') }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/letters/new'))
    await waitFor(() => expect(screen.getByRole('textbox', body)).toHaveValue(''))
  })

  it('«Удалить» у черновика и друга — в меню «…», подтверждение остаётся', async () => {
    server.use(
      http.get(`*/api/letters/${letter.id}`, () => HttpResponse.json(letter)),
      http.get('*/api/friends', () => HttpResponse.json([friend])),
    )
    await signInForTest()
    const router = renderAt(`/letters/${letter.id}/edit`)

    const more = await screen.findByRole('button', { name: t('actions.more', 'common') })
    expect(screen.queryByRole('button', { name: t('editor.delete', 'letters') })).toBeNull()
    await userEvent.click(more)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: t('editor.delete', 'letters') })).toBeNull()
    expect(more).toHaveFocus()

    await userEvent.click(more)
    await userEvent.click(screen.getByRole('button', { name: t('editor.delete', 'letters') }))
    expect(screen.getByText(t('editor.deleteConfirm', 'letters'))).toBeInTheDocument()

    await router.navigate('/profile')
    const about = t('actions.moreAbout', 'common').replace('{{subject}}', friend.username)
    await userEvent.click(await screen.findByRole('button', { name: about }))
    await userEvent.click(screen.getByRole('button', { name: t('list.unfriend', 'friends') }))
    expect(
      screen.getByRole('button', { name: t('list.unfriendConfirmYes', 'friends') }),
    ).toBeInTheDocument()
  })
})
