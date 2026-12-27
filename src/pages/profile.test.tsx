import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { cityName } from '../features/city'
import i18n from '../shared/i18n'
import { t } from '../test/i18n'
import { me } from '../test/msw/handlers'
import { server } from '../test/msw/server'
import { renderAt } from '../test/render'
import { signInForTest } from '../test/session'

const tab = (key: string) => screen.findByRole('link', { name: t(`profile.${key}`, 'friends') })
const heading = (key: string, ns = 'friends') => screen.findByRole('heading', { name: t(key, ns) })

describe('профиль', () => {
  it('кто я — сверху на каждой вкладке, друзья и поиск разделены', async () => {
    await signInForTest()
    const router = renderAt('/profile')

    expect(await screen.findByRole('heading', { level: 1, name: 'me_user' })).toBeInTheDocument()
    if (!me.city) throw new Error('у тестового пользователя нет города')
    expect(screen.getByText(cityName(me.city, i18n.language))).toBeInTheDocument()

    expect(await heading('list.title')).toBeInTheDocument()
    expect(await heading('requests.incoming')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: t('search.title', 'friends') })).toBeNull()

    await userEvent.click(await tab('search'))
    expect(router.state.location.pathname).toBe('/profile/search')
    expect(await heading('search.title')).toBeInTheDocument()
    expect(await heading('requests.outgoing')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: t('list.title', 'friends') })).toBeNull()

    await userEvent.click(await tab('settings'))
    expect(await heading('account.title', 'auth')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'me_user' })).toBeInTheDocument()
  })

  it('без друзей список ведёт в поиск', async () => {
    server.use(http.get('*/api/friends', () => HttpResponse.json([])))
    await signInForTest()
    renderAt('/profile')

    expect(await screen.findByRole('link', { name: t('list.find', 'friends') })).toHaveAttribute(
      'href',
      '/profile/search',
    )
  })

  it.each([
    ['/friends', '/profile'],
    ['/account', '/profile/settings'],
  ])('прежний адрес %s ведёт на %s', async (from, to) => {
    await signInForTest()
    const router = renderAt(from)

    await screen.findByRole('heading', { level: 1, name: 'me_user' })
    expect(router.state.location.pathname).toBe(to)
  })
})
