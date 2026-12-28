import { expect, test } from '@playwright/test'

import { befriend, createUser, newContext } from './helpers'
import type { E2EUser } from './helpers'
import type { Page } from '@playwright/test'

async function login(page: Page, user: E2EUser): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль', { exact: true }).fill(user.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Профиль' })).toBeVisible()
}

test('анкету заполняют, открывают друзьям и закрывают', async ({ page, request, browser }) => {
  const owner = await createUser(request)
  const friend = await createUser(request)
  await befriend(request, owner, friend)

  await login(page, owner)
  await page.goto('/profile/about')
  await page.getByRole('link', { name: 'Заполнить' }).click()

  await page
    .getByLabel('О себе')
    .fill('Пишу длинные письма по вечерам. Расскажи, что видно из твоего окна.')
  await page.getByLabel('Дата рождения').fill('1996-04-12')
  await page.getByRole('checkbox', { name: 'Русский', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Чай' }).check()
  await page.getByRole('radio', { name: 'Мои друзья' }).check()
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // Нижнюю границу интересов знает сервер: одного мало, введённое остаётся в форме
  await expect(page.getByRole('alert')).toContainText('от 3 до 10')
  await page.getByRole('checkbox', { name: 'Книги' }).check()
  await page.getByRole('checkbox', { name: 'Кошки' }).check()
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.getByText('Видна друзьям')).toBeVisible()
  await expect(page.getByRole('article').getByRole('listitem')).toHaveText([
    'Чай',
    'Книги',
    'Кошки',
  ])

  const friendContext = await newContext(browser)
  const friendPage = await friendContext.newPage()
  await login(friendPage, friend)
  await friendPage.goto('/profile')
  await friendPage.getByRole('link', { name: owner.username }).click()
  await expect(friendPage.getByText('Пишу длинные письма')).toBeVisible()
  await expect(friendPage.getByText(/лет, Москва|года?, Москва/)).toBeVisible()
  await expect(friendPage.getByText('1996')).toHaveCount(0)

  await page.getByRole('link', { name: 'Изменить' }).click()
  await page.getByRole('radio', { name: 'Только я' }).check()
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText('Видна только вам')).toBeVisible()

  await friendPage.reload()
  await expect(friendPage.getByText('Анкета закрыта или ещё не заполнена')).toBeVisible()
  await friendContext.close()
})
