import { expect } from '@playwright/test'
import type { APIRequestContext, Browser, BrowserContext, Page } from '@playwright/test'

/** Бэкенд e2e ходит напрямую, минуя Vite-прокси: так пользователи готовятся одним запросом. */
export const API_BASE_URL = process.env.E2E_API_BASE_URL ?? 'http://localhost:8000'
const WEB_BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5174'

export interface E2EUser {
  email: string
  username: string
  password: string
}

let sequence = 0

/** Уникальный пользователь на прогон: база бэкенда общая, повторный email или username не пройдёт. */
export function newUser(): E2EUser {
  sequence += 1
  // Номер воркера: при параллельном прогоне два сценария стартуют в одну миллисекунду
  const worker = process.env.TEST_PARALLEL_INDEX ?? '0'
  const stamp = `${Date.now().toString(36)}_${worker}_${sequence}`.toLowerCase()
  return {
    email: `e2e.${stamp}@example.com`,
    username: `e2e_${stamp}`.slice(0, 32),
    password: 'password123',
  }
}

/** Москва из сеяного справочника: город обязателен, чтобы продукты вроде письма работали. */
export const DEFAULT_CITY_ID = 1

/**
 * Пользователь создаётся через API: сценарий проверяет вход и сессию, а не форму регистрации.
 * Город проставляется тем же API, что и экран выбора: `cityId: null` оставляет пользователя
 * без города — так проверяется сам шаг выбора.
 */
export async function createUser(
  request: APIRequestContext,
  user: E2EUser = newUser(),
  cityId: number | null = DEFAULT_CITY_ID,
): Promise<E2EUser> {
  const response = await request.post(`${API_BASE_URL}/auth/register`, { data: user })
  if (!response.ok()) {
    throw new Error(
      `Не удалось создать пользователя: ${response.status()} ${await response.text()}`,
    )
  }
  if (cityId === null) return user

  // Регистрация токенов не выдаёт — сначала подтверждение адреса. Локально провайдер
  // подтверждает его сам, поэтому вход отдельным запросом работает без письма.
  const token = await apiAccessToken(request, user)
  const withCity = await request.patch(`${API_BASE_URL}/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { city_id: cityId },
  })
  if (!withCity.ok()) {
    throw new Error(`Не удалось выбрать город: ${withCity.status()} ${await withCity.text()}`)
  }
  return user
}

/** Выбор города на экране онбординга: страна → город с поиском. Дальше продукт доступен только с городом. */
export async function chooseCity(page: Page, city: string): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Выберите город' })).toBeVisible()
  // Первый шаг — страна; названия городов одинаковы в разных странах, поэтому фиксированная
  // страна сценария: справочник e2e — сеяный, а локаль ru-RU
  await page.getByRole('button', { name: 'Россия' }).click()
  await page.getByPlaceholder('Найти город…').fill(city)
  // Радиокнопка справочника визуально спрятана внутри подписи: пользователь кликает по подписи
  await page.locator('label', { hasText: city }).click()
  await expect(page.getByRole('radio', { name: new RegExp(city) })).toBeChecked()
  await page.getByRole('button', { name: 'Сохранить' }).click()
}

/** «Запечатать» открывает выбор марки; марка необязательна, по умолчанию письмо уходит без неё. */
export async function sealWithoutStamp(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Запечатать' }).click()
  const dialog = page.getByRole('dialog', { name: 'Выберите марку' })
  await expect(dialog.getByRole('radio', { name: /Без марки/ })).toBeChecked()
  await dialog.getByRole('button', { name: 'Запечатать' }).click()
  await expect(dialog).toHaveCount(0)
}

/** Второй браузерный контекст: свои cookie и localStorage, как другое устройство. */
export function newContext(browser: Browser): Promise<BrowserContext> {
  return browser.newContext({ baseURL: WEB_BASE_URL, locale: 'ru-RU' })
}

/** Access-токен через API: подготовка сценариев не зависит от экранов входа. */
export async function apiAccessToken(request: APIRequestContext, user: E2EUser): Promise<string> {
  const response = await request.post(`${API_BASE_URL}/auth/login`, {
    form: { username: user.email, password: user.password },
  })
  if (!response.ok()) {
    throw new Error(`Не удалось войти через API: ${response.status()} ${await response.text()}`)
  }
  return ((await response.json()) as { access_token: string }).access_token
}

/** Дружба через API: e2e проверяет список друзей, а не форму заявки. */
export async function befriend(
  request: APIRequestContext,
  sender: E2EUser,
  recipient: E2EUser,
): Promise<void> {
  const senderToken = await apiAccessToken(request, sender)
  const recipientToken = await apiAccessToken(request, recipient)

  const sent = await request.post(`${API_BASE_URL}/friends/requests`, {
    headers: { Authorization: `Bearer ${senderToken}` },
    data: { recipient_username: recipient.username },
  })
  if (!sent.ok()) {
    throw new Error(`Не удалось отправить заявку: ${sent.status()} ${await sent.text()}`)
  }

  const incoming = await request.get(`${API_BASE_URL}/friends/requests/incoming`, {
    headers: { Authorization: `Bearer ${recipientToken}` },
  })
  const requests = (await incoming.json()) as { id: string; sender_username: string }[]
  const requestId = requests.find((item) => item.sender_username === sender.username)?.id
  if (!requestId) throw new Error('Получатель не видит заявку')

  const accepted = await request.post(`${API_BASE_URL}/friends/requests/${requestId}/accept`, {
    headers: { Authorization: `Bearer ${recipientToken}` },
  })
  if (!accepted.ok()) {
    throw new Error(`Не удалось принять заявку: ${accepted.status()} ${await accepted.text()}`)
  }
}

/** Письмо через API — создать, запечатать, отправить: так у пары появляется диалог. */
export async function sendLetter(
  request: APIRequestContext,
  sender: E2EUser,
  recipient: E2EUser,
  body: string,
): Promise<string> {
  const headers = { Authorization: `Bearer ${await apiAccessToken(request, sender)}` }
  const created = await request.post(`${API_BASE_URL}/letters`, {
    headers,
    data: { recipient_username: recipient.username, body },
  })
  if (!created.ok()) {
    throw new Error(`Не удалось создать письмо: ${created.status()} ${await created.text()}`)
  }
  const { id } = (await created.json()) as { id: string }

  for (const step of ['seal', 'send']) {
    const response = await request.post(`${API_BASE_URL}/letters/${id}/${step}`, {
      headers,
      data: {},
    })
    if (!response.ok()) {
      throw new Error(`Не удалось выполнить ${step}: ${response.status()} ${await response.text()}`)
    }
  }
  return id
}

export async function signIn(page: Page, user: E2EUser): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль').fill(user.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  // Ждём, пока приложение действительно открылось: после входа с городом это стол,
  // без города — шаг выбора. Иначе следующий шаг сценария угонится за навигацией.
  await expect(page.getByRole('heading', { name: /^Стол$|Выберите город/ })).toBeVisible()
}
