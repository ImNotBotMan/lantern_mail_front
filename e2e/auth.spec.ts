import { expect, test } from '@playwright/test'

import { chooseCity, createUser, newUser, signIn } from './helpers'

test('анонимного уводит на вход и после входа возвращает на запрошенный адрес', async ({
  page,
  request,
}) => {
  const user = await createUser(request)

  await page.goto('/account')
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()

  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль').fill(user.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  await expect(page.getByText(user.username)).toBeVisible()
})

test('регистрация показывает подтверждение почты, после входа — выбор города', async ({ page }) => {
  const user = newUser()

  await page.goto('/register')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Имя').fill(user.username)
  await page.getByLabel('Пароль').fill(user.password)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()

  // Токенов регистрация не выдаёт: сессии нет, пока адрес не подтверждён
  await expect(page.getByRole('heading', { name: 'Проверьте почту' })).toBeVisible()
  await expect(page.getByText(user.email)).toBeVisible()

  // Локально провайдер подтверждает адрес сам: вход работает без реального письма
  await page.getByRole('link', { name: 'Уже есть аккаунт? Войти' }).click()
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль').fill(user.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  await chooseCity(page, 'Санкт-Петербург')
  await expect(page.getByRole('heading', { name: 'Стол', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Профиль' }).click()
  await page.getByRole('link', { name: 'Настройки' }).click()
  await expect(page.getByText(user.username)).toBeVisible()
})

test('неверный пароль показывается под полем', async ({ page, request }) => {
  const user = await createUser(request)

  await page.goto('/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль').fill('wrong-password')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  await expect(page.getByText('Неверный email или пароль')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
})

test('выход закрывает сессию и после перезагрузки', async ({ page, request }) => {
  const user = await createUser(request)
  await signIn(page, user)
  await expect(page.getByRole('heading', { name: 'Стол', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Профиль' }).click()
  await page.getByRole('link', { name: 'Настройки' }).click()
  await page.getByRole('button', { name: 'Выйти', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
})
