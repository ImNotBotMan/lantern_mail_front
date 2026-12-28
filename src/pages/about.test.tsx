import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import type { ProfileOption } from '../api/types'
import { cityName } from '../features/city'
import { optionName } from '../features/profile/optionName'
import i18n from '../shared/i18n'
import { t as translate } from '../test/i18n'
import {
  annaProfile,
  emptyProfile,
  myProfile,
  petersburg,
  profileOptions,
} from '../test/msw/handlers'
import { server } from '../test/msw/server'
import { renderAt } from '../test/render'
import { signInForTest } from '../test/session'

const t = (key: string) => translate(key, 'profile')
const age = (count: number) => i18n.t('age', { ns: 'profile', count })
const button = (key: string) => screen.findByRole('button', { name: translate(key, 'common') })

const allInterests = profileOptions.interest_groups[0]!.interests
const named = (options: ProfileOption[], code: string) =>
  optionName(
    options.find((option) => option.code === code)!,
    i18n.language,
  )
const interest = (code: string) => named(allInterests, code)

/** Собирает тела PATCH, чтобы видеть, что именно ушло на сервер. */
function recordUpdates(): unknown[] {
  const sent: unknown[] = []
  server.use(
    http.patch('*/api/users/me/profile', async ({ request }) => {
      const body = (await request.json()) as object
      sent.push(body)
      return HttpResponse.json({ ...myProfile, ...body })
    }),
  )
  return sent
}

function refuseUpdate(error: string): void {
  server.use(
    http.patch('*/api/users/me/profile', () =>
      HttpResponse.json({ error, message: error }, { status: 422 }),
    ),
  )
}

async function openForm() {
  await signInForTest()
  const router = renderAt('/profile/about/edit')
  await screen.findByRole('textbox', { name: t('about') })
  return router
}

describe('моя анкета', () => {
  it('пустая анкета предлагает заполнить её', async () => {
    server.use(http.get('*/api/users/me/profile', () => HttpResponse.json(emptyProfile)))
    await signInForTest()
    renderAt('/profile/about')

    expect(await screen.findByText(t('empty'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t('fill') })).toHaveAttribute(
      'href',
      '/profile/about/edit',
    )
  })

  it('показывает возраст, языки и интересы в порядке выбора и кто её видит', async () => {
    await signInForTest()
    renderAt('/profile/about')

    expect(await screen.findByText(age(30))).toBeInTheDocument()
    expect(screen.getByText(myProfile.about!)).toBeInTheDocument()
    const languages = ['en', 'ru'].map((code) => named(profileOptions.languages, code)).join(', ')
    expect(screen.getByText(languages)).toBeInTheDocument()

    const stamps = within(screen.getByRole('article')).getAllByRole('listitem')
    expect(stamps.map((stamp) => stamp.textContent)).toEqual(['tea', 'books', 'cats'].map(interest))
    expect(screen.getByText(t('visibleToMe'))).toBeInTheDocument()
  })

  it('на сервер уходят только изменённые поля, затем открывается анкета', async () => {
    const sent = recordUpdates()
    const router = await openForm()

    await userEvent.click(screen.getByRole('checkbox', { name: interest('films') }))
    await userEvent.click(screen.getByRole('radio', { name: t('friends') }))
    await userEvent.click(await button('actions.save'))

    expect(await screen.findByText(t('visibleToFriends'))).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/about')
    expect(sent).toEqual([
      { interests: ['tea', 'books', 'cats', 'films'], visible_to_friends: true },
    ])
  })

  it('стёртые дата и текст уходят как null', async () => {
    const sent = recordUpdates()
    await openForm()

    await userEvent.clear(screen.getByLabelText(t('birthDate')))
    await userEvent.clear(screen.getByRole('textbox', { name: t('about') }))
    await userEvent.click(await button('actions.save'))

    await waitFor(() => expect(sent).toEqual([{ about: null, birth_date: null }]))
  })

  it('без изменений запроса нет', async () => {
    const sent = recordUpdates()
    const router = await openForm()

    await userEvent.click(await button('actions.save'))

    await waitFor(() => expect(router.state.location.pathname).toBe('/profile/about'))
    expect(sent).toEqual([])
  })

  it('на верхней границе невыбранные варианты выключены', async () => {
    const languages = ['ru', 'en', 'de', 'fr', 'it', 'es'].map((code) => ({
      code,
      name_ru: code,
      name_en: code,
    }))
    server.use(
      http.get('*/api/profile-options', () => HttpResponse.json({ ...profileOptions, languages })),
    )
    await openForm()

    for (const code of ['de', 'fr', 'it']) {
      await userEvent.click(screen.getByRole('checkbox', { name: code }))
    }
    expect(screen.getByRole('checkbox', { name: 'es' })).toBeDisabled()

    await userEvent.click(screen.getByRole('checkbox', { name: 'ru' }))
    expect(screen.getByRole('checkbox', { name: 'es' })).toBeEnabled()
  })

  it.each([
    ['invalid_interests', 'interests'],
    ['invalid_languages', 'languages'],
  ])('ошибка %s видна у своего списка, введённое остаётся', async (code, legend) => {
    refuseUpdate(code)
    await openForm()

    await userEvent.click(screen.getByRole('checkbox', { name: interest('tea') }))
    await userEvent.click(await button('actions.save'))

    const group = screen.getByRole('group', { name: t(legend) })
    expect(await within(group).findByRole('alert')).toHaveTextContent(translate(code, 'errors'))
    expect(screen.getByRole('checkbox', { name: interest('tea') })).not.toBeChecked()
  })

  it('ошибка даты видна у поля даты', async () => {
    refuseUpdate('invalid_birth_date')
    await openForm()

    await userEvent.clear(screen.getByLabelText(t('birthDate')))
    await userEvent.click(await button('actions.save'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      translate('invalid_birth_date', 'errors'),
    )
    expect(screen.getByLabelText(t('birthDate'))).toBeInvalid()
  })
})

describe('анкета друга', () => {
  it('открывается по имени в списке друзей', async () => {
    await signInForTest()
    const router = renderAt('/profile')

    await userEvent.click(await screen.findByRole('link', { name: 'anna' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'anna' })).toBeInTheDocument()
    expect(await screen.findByText(annaProfile.about!)).toBeInTheDocument()
    expect(
      screen.getByText(`${age(31)}, ${cityName(petersburg, i18n.language)}`),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/friends/anna')
  })

  it('без города и возраста строки о них нет', async () => {
    server.use(
      http.get('*/api/users/:username/profile', () =>
        HttpResponse.json({ ...annaProfile, age: null, city: null }),
      ),
    )
    await signInForTest()
    renderAt('/profile/friends/anna')

    expect((await screen.findByRole('article')).firstChild).toHaveTextContent(annaProfile.about!)
  })

  it('закрытая анкета — объяснение, а не ошибка', async () => {
    server.use(
      http.get('*/api/users/:username/profile', () =>
        HttpResponse.json({ error: 'not_found', message: 'Not found' }, { status: 404 }),
      ),
    )
    await signInForTest()
    renderAt('/profile/friends/anna')

    expect(await screen.findByText(t('friendUnavailable'))).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
