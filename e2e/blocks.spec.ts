import { expect, test } from '@playwright/test'

import { befriend, createUser, newContext, signIn } from './helpers'

test('блокировка рвёт дружбу и прячет людей друг от друга, пока её не снимут', async ({
  page,
  request,
  browser,
}) => {
  const anna = await createUser(request)
  const boris = await createUser(request)
  await befriend(request, anna, boris)

  await signIn(page, anna)
  await page.getByRole('link', { name: 'Профиль' }).click()
  await page.getByRole('button', { name: `Ещё: ${boris.username}` }).click()
  await page.getByRole('button', { name: 'Заблокировать' }).click()
  await expect(page.getByText(`Заблокировать ${boris.username}?`)).toBeVisible()
  await expect(page.getByText(/Письма в пути, в том числе ваши, будут отменены/)).toBeVisible()
  await page.getByRole('button', { name: 'Заблокировать' }).click()
  await expect(page.getByText('Пока ни одного друга')).toBeVisible()

  const context = await newContext(browser)
  try {
    const other = await context.newPage()
    await signIn(other, boris)
    await other.getByRole('link', { name: 'Профиль' }).click()
    await expect(other.getByText('Пока ни одного друга')).toBeVisible()
    await other.getByRole('link', { name: 'Поиск' }).click()
    await other.getByLabel('Найти по имени').fill(anna.username)
    await expect(other.getByText('Никого не нашлось')).toBeVisible()

    await page.getByRole('link', { name: 'Настройки' }).click()
    await expect(page.getByRole('heading', { name: 'Заблокированные' })).toBeVisible()
    await page.getByRole('button', { name: `Разблокировать: ${boris.username}` }).click()
    await expect(page.getByRole('heading', { name: 'Заблокированные' })).toHaveCount(0)

    await other.reload()
    await other.getByLabel('Найти по имени').fill(anna.username)
    await expect(other.getByRole('button', { name: 'Добавить в друзья' })).toBeVisible()
  } finally {
    await context.close()
  }
})
