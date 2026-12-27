import { expect, test } from '@playwright/test'

import {
  API_BASE_URL,
  apiAccessToken,
  befriend,
  createUser,
  DEFAULT_CITY_ID,
  newContext,
  newUser,
  sealWithoutStamp,
  sendLetter,
  signIn,
} from './helpers'

const LETTER_BODY = 'Здравствуй, друг! Пишу тебе первым письмом.'

/**
 * Доставка не мгновенная: ожидание зависит от городов и `DELIVERY_MIN_SECONDS`/
 * `DELIVERY_MAX_SECONDS` бэкенда. С константами в пару секунд прогон занимает пару секунд,
 * с часовыми — часы, поэтому тест ждёт доставку опросом API, а не фиксированной паузой.
 */
const DELIVERY_TIMEOUT_MS = Number(process.env.E2E_DELIVERY_TIMEOUT_MS ?? 150_000)

test('письмо: запечатать, отправить, конверт у получателя, доставка и прочтение', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(DELIVERY_TIMEOUT_MS + 60_000)

  // Разные города: путь письма виден на конверте и в самом письме
  const sender = await createUser(request, newUser(), DEFAULT_CITY_ID)
  const recipient = await createUser(request, newUser(), DEFAULT_CITY_ID + 1)
  await befriend(request, sender, recipient)

  // 1. Отправитель пишет письмо и запечатывает его. Писем ещё нет, поэтому стол зовёт написать первое.
  await signIn(page, sender)
  await page.getByRole('link', { name: 'Написать первое письмо' }).click()
  await expect(page.getByRole('heading', { name: 'Новое письмо' })).toBeVisible()

  await page.getByLabel(`@${recipient.username}`).check()
  await page.getByLabel('Текст письма').fill(LETTER_BODY)
  await sealWithoutStamp(page)

  await expect(page.getByRole('heading', { name: 'Письмо' })).toBeVisible()
  await expect(page.getByText('Запечатано').first()).toBeVisible()

  // 2. Отправка спрашивает подтверждение: письмо уходит насовсем.
  await page.getByRole('button', { name: 'Отправить' }).click()
  await expect(page.getByText(/Письмо уйдёт к получателю/)).toBeVisible()
  await page.getByRole('button', { name: 'Отправить' }).click()
  await expect(page.getByText('В пути').first()).toBeVisible()

  const context = await newContext(browser)
  const recipientPage = await context.newPage()
  try {
    // 3. Получатель видит конверт: отправитель есть, текста и времени доставки нет.
    await signIn(recipientPage, recipient)
    await recipientPage.goto('/inbox')

    await expect(recipientPage.getByRole('link', { name: sender.username })).toBeVisible()
    await expect(recipientPage.getByText(LETTER_BODY)).toHaveCount(0)

    await recipientPage.getByRole('link', { name: sender.username }).click()
    await expect(recipientPage.getByText(/Письмо в пути/)).toBeVisible()
    await expect(recipientPage.getByText('Москва → Санкт-Петербург')).toBeVisible()
    await expect(recipientPage.getByText(LETTER_BODY)).toHaveCount(0)

    // Уходим с конверта до доставки: на открытом экране письмо раскрылось бы само и сразу
    // стало прочитанным.
    await recipientPage.getByRole('navigation').getByRole('link', { name: 'Стол' }).click()

    // 4. Доставку определяет время: ждём её опросом API.
    const token = await apiAccessToken(request, recipient)
    await expect
      .poll(
        async () => {
          const response = await request.get(`${API_BASE_URL}/letters/inbox`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const letters = (await response.json()) as { view: string }[]
          return letters[0]?.view ?? 'empty'
        },
        { timeout: DELIVERY_TIMEOUT_MS, intervals: [2000] },
      )
      .toBe('incoming')

    // 5. Доставленное письмо открывается, и само открытие фиксирует прочтение.
    await recipientPage.goto('/inbox')
    await recipientPage.getByRole('button', { name: 'Обновить' }).click()
    await expect(recipientPage.getByText('Доставлено').first()).toBeVisible()

    await recipientPage.getByRole('link', { name: sender.username }).click()
    await expect(recipientPage.getByText(LETTER_BODY)).toBeVisible()
    await expect(recipientPage.getByText('Прочитано').first()).toBeVisible()

    // 6. Отправитель видит в отправленных, что письмо прочитано.
    await page.goto('/sent')
    await expect(page.getByText('Прочитано').first()).toBeVisible()
  } finally {
    await context.close()
  }
})

test('письмо себе: после открытия уходит со стола прочитанным', async ({ page, request }) => {
  test.setTimeout(DELIVERY_TIMEOUT_MS + 60_000)

  const user = await createUser(request)
  await sendLetter(request, user, user, LETTER_BODY)
  const token = await apiAccessToken(request, user)
  await expect
    .poll(
      async () => {
        const response = await request.get(`${API_BASE_URL}/letters/inbox`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        return ((await response.json()) as { view: string }[])[0]?.view ?? 'empty'
      },
      { timeout: DELIVERY_TIMEOUT_MS, intervals: [2000] },
    )
    .toBe('incoming')

  await signIn(page, user)
  const unread = page.getByRole('link', { name: /^Непрочитанное/ })
  await unread.click()
  await expect(page.getByText('Прочитано').first()).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Стол' }).click()
  await expect(page.getByRole('heading', { name: 'Стол' })).toBeVisible()
  await expect(unread).toHaveCount(0)
})
