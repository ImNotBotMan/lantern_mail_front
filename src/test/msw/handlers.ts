import { http, HttpResponse, ws } from 'msw'

import type {
  City,
  ConversationCard,
  ConversationFeed,
  Country,
  Friend,
  IncomingFriendRequest,
  IncomingLetter,
  IncomingLetterPreview,
  LetterResponse,
  OutgoingFriendRequest,
  OwnProfile,
  ProfileOptions,
  PublicProfile,
  Stamp,
  TokenResponse,
  UserResponse,
  UserSearchResult,
} from '../../api/types'

const BASE = '*/api'

export const tokens: TokenResponse = {
  access_token: 'access-1',
  refresh_token: 'refresh-1',
  token_type: 'bearer',
  expires_in: 900,
}

export const moscow: City = {
  id: 1,
  name_ru: 'Москва',
  name_en: 'Moscow',
  country_ru: 'Россия',
  country_en: 'Russia',
  country_code: 'RU',
  latitude: 55.7558,
  longitude: 37.6173,
}

export const petersburg: City = {
  id: 2,
  name_ru: 'Санкт-Петербург',
  name_en: 'Saint Petersburg',
  country_ru: 'Россия',
  country_en: 'Russia',
  country_code: 'RU',
  latitude: 59.9343,
  longitude: 30.3351,
}

export const cities: City[] = [moscow, petersburg]

export const countries: Country[] = [
  { country_code: 'RU', name_ru: 'Россия', name_en: 'Russia', city_count: cities.length },
]

export const me: UserResponse = {
  id: 1,
  username: 'me_user',
  created_at: '2026-01-01T12:00:00Z',
  city: moscow,
  city_changed_at: '2026-01-01T12:00:00Z',
}

/** Тот же профиль до выбора города: с него начинается новый пользователь. */
export const meWithoutCity: UserResponse = {
  ...me,
  city: null,
  city_changed_at: null,
}

export const letter: LetterResponse = {
  view: 'sender',
  id: '11111111-1111-1111-1111-111111111111',
  status: 'draft',
  recipient_username: 'anna',
  body: 'Привет',
  wrapper: { postcard_id: null, seal_id: null, stamp_id: null },
  sender_city: null,
  recipient_city: null,
  created_at: '2026-01-01T12:00:00Z',
  sealed_at: null,
  sent_at: null,
  deliver_at: null,
  read_at: null,
  stamp_transferred_at: null,
}

export const sealedLetter: LetterResponse = {
  ...letter,
  id: '22222222-2222-2222-2222-222222222222',
  status: 'sealed',
  sealed_at: '2026-01-02T12:00:00Z',
}

export const transitLetter: LetterResponse = {
  ...letter,
  id: '33333333-3333-3333-3333-333333333333',
  status: 'in_transit',
  sender_city: moscow,
  recipient_city: petersburg,
  sealed_at: '2026-01-02T12:00:00Z',
  sent_at: '2026-01-03T12:00:00Z',
  deliver_at: '2026-01-10T12:00:00Z',
}

/** Письмо в пути глазами получателя: день прилёта, но ни текста, ни времени. */
export const envelope: IncomingLetterPreview = {
  view: 'incoming_preview',
  id: '44444444-4444-4444-4444-444444444444',
  status: 'in_transit',
  sender_username: 'boris',
  wrapper: { postcard_id: null, seal_id: null, stamp_id: null },
  sender_city: moscow,
  recipient_city: petersburg,
  deliver_on: '2026-01-10',
}

/** Доставленное письмо глазами получателя. */
export const incomingLetter: IncomingLetter = {
  view: 'incoming',
  id: '55555555-5555-5555-5555-555555555555',
  status: 'delivered',
  sender_username: 'boris',
  body: 'Привет',
  wrapper: { postcard_id: null, seal_id: null, stamp_id: null },
  sender_city: moscow,
  recipient_city: petersburg,
  delivered_at: '2026-01-05T12:00:00Z',
  read_at: null,
  stamp_transferred_at: null,
}

/** Доставленное письмо, которое уже прочитали. */
export const readIncomingLetter: IncomingLetter = {
  ...incomingLetter,
  id: '66666666-6666-6666-6666-666666666666',
  status: 'read',
  read_at: '2026-01-07T12:05:00Z',
}

export const friend: Friend = { username: 'anna', friends_since: '2026-01-01T12:00:00Z' }

/** Марка с остатком и картинкой-заглушкой: `image_url` пока `null` у всех видов. */
export const winterStamp: Stamp = {
  id: 1,
  name_ru: 'Первая зимняя',
  name_en: 'First winter',
  description: 'Свет в темноте долгих писем.',
  image_url: null,
  quantity: 4,
}

/** Вид без запаса: сервер его тоже отдаёт, клиент помечает «закончилось». */
export const doveStamp: Stamp = {
  id: 2,
  name_ru: 'Голубь',
  name_en: 'Dove',
  description: 'Проверенный курьер на ближние расстояния.',
  image_url: null,
  quantity: 0,
}

export const stamps: Stamp[] = [winterStamp, doveStamp]

export const incomingRequest: IncomingFriendRequest = {
  id: '22222222-2222-2222-2222-222222222222',
  sender_username: 'boris',
  created_at: '2026-01-02T12:00:00Z',
}

export const outgoingRequest: OutgoingFriendRequest = {
  id: '33333333-3333-3333-3333-333333333333',
  recipient_username: 'anna',
  created_at: '2026-01-03T12:00:00Z',
}

export const searchResult: UserSearchResult = {
  username: 'anna',
  relationship: 'none',
  request_id: null,
}

const interests = [
  { code: 'books', name_ru: 'Книги', name_en: 'Books' },
  { code: 'films', name_ru: 'Кино', name_en: 'Films' },
  { code: 'tea', name_ru: 'Чай', name_en: 'Tea' },
  { code: 'cats', name_ru: 'Кошки', name_en: 'Cats' },
]

export const profileOptions: ProfileOptions = {
  interest_groups: [{ code: 'all', name_ru: 'Разное', name_en: 'Various', interests }],
  languages: [
    { code: 'ru', name_ru: 'Русский', name_en: 'Russian' },
    { code: 'en', name_ru: 'Английский', name_en: 'English' },
  ],
}

export const emptyProfile: OwnProfile = {
  age: null,
  birth_date: null,
  interests: [],
  languages: [],
  about: null,
  visible_to_friends: false,
}

export const myProfile: OwnProfile = {
  age: 30,
  birth_date: '1996-04-12',
  interests: ['tea', 'books', 'cats'],
  languages: ['en', 'ru'],
  about: 'Пишу по вечерам',
  visible_to_friends: false,
}

export const annaProfile: PublicProfile = {
  username: 'anna',
  city: petersburg,
  age: 31,
  interests: ['cats', 'tea', 'books'],
  languages: ['ru'],
  about: 'Расскажи, что видно из окна',
}

/** Диалог с другом: последнее письмо — текстом. */
export const annaChat: ConversationCard = {
  id: 'aaaaaaaa-0000-0000-0000-000000000001',
  is_self: false,
  peer_username: 'anna',
  can_write: true,
  last_event_at: '2026-01-05T12:00:00Z',
  preview: { letter_id: letter.id, kind: 'text', body: 'Привет' },
}

/** Замороженный после unfriend диалог, где к нам летит письмо: текста в превью нет. */
export const borisChat: ConversationCard = {
  id: 'aaaaaaaa-0000-0000-0000-000000000002',
  is_self: false,
  peer_username: 'boris',
  can_write: false,
  last_event_at: '2026-01-04T12:00:00Z',
  preview: { letter_id: envelope.id, kind: 'in_transit', body: null },
}

/** Чат «Себе»: собеседника нет, сервер ставит его в конец списка. */
export const selfChat: ConversationCard = {
  id: 'aaaaaaaa-0000-0000-0000-000000000003',
  is_self: true,
  peer_username: null,
  can_write: true,
  last_event_at: '2026-01-06T12:00:00Z',
  preview: { letter_id: letter.id, kind: 'text', body: 'Письмо в будущее' },
}

export function feedOf(
  card: ConversationCard,
  items: ConversationFeed['items'] = [],
  nextCursor: string | null = null,
): ConversationFeed {
  const { id, is_self, peer_username, can_write } = card
  return { conversation: { id, is_self, peer_username, can_write }, items, next_cursor: nextCursor }
}

/**
 * Realtime-шина. Без хендлера MSW счёл бы сокет неучтённым запросом, а layout продукта
 * подключается к ней на каждом экране. Тест шлёт события через `chatSocket.broadcast`.
 */
export const chatSocket = ws.link('*/api/ws')

export function unauthorized() {
  return HttpResponse.json(
    { error: 'not_authenticated', message: 'Not authenticated' },
    { status: 401 },
  )
}

export function sessionRejected() {
  return HttpResponse.json(
    { error: 'invalid_refresh_token', message: 'Invalid refresh token' },
    { status: 401 },
  )
}

/** Хендлеры по формам контракта: тесты клиента не зависят от реализации бэкенда. */
export const handlers = [
  http.post(`${BASE}/auth/login`, () => HttpResponse.json(tokens)),
  http.post(`${BASE}/auth/register`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string }
    return HttpResponse.json({ email, verification_required: true }, { status: 202 })
  }),
  http.post(`${BASE}/auth/password/reset`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${BASE}/auth/refresh`, () => HttpResponse.json(tokens)),
  http.post(`${BASE}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${BASE}/auth/logout-all`, () => new HttpResponse(null, { status: 204 })),

  http.get(`${BASE}/users/me`, () => HttpResponse.json(me)),
  http.patch(`${BASE}/users/me`, async ({ request }) => {
    const { city_id } = (await request.json()) as { city_id: number }
    const city = cities.find((item) => item.id === city_id) ?? null
    return HttpResponse.json({ ...me, city, city_changed_at: '2026-02-01T12:00:00Z' })
  }),
  http.get(`${BASE}/profile-options`, () => HttpResponse.json(profileOptions)),
  http.get(`${BASE}/users/me/profile`, () => HttpResponse.json(myProfile)),
  http.patch(`${BASE}/users/me/profile`, async ({ request }) =>
    HttpResponse.json({ ...myProfile, ...((await request.json()) as object) }),
  ),
  http.get(`${BASE}/users/:username/profile`, () => HttpResponse.json(annaProfile)),
  http.get(`${BASE}/cities`, ({ request }) => {
    const country = new URL(request.url).searchParams.get('country')
    return HttpResponse.json(
      country ? cities.filter((city) => city.country_code === country) : cities,
    )
  }),
  http.get(`${BASE}/countries`, () => HttpResponse.json(countries)),
  http.get(`${BASE}/users/search`, ({ request }) => {
    const query = new URL(request.url).searchParams.get('q') ?? ''
    if (query.length < 3) {
      return HttpResponse.json(
        { error: 'validation_error', message: 'Request validation failed' },
        { status: 422 },
      )
    }
    return HttpResponse.json([searchResult])
  }),

  http.get(`${BASE}/letters/sent`, () => HttpResponse.json([letter])),
  http.get(`${BASE}/letters/inbox`, () => HttpResponse.json([])),
  http.get(`${BASE}/letters/:id`, () => HttpResponse.json(letter)),
  http.post(`${BASE}/letters`, () => HttpResponse.json(letter, { status: 201 })),
  http.patch(`${BASE}/letters/:id`, () => HttpResponse.json(letter)),
  http.delete(`${BASE}/letters/:id`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${BASE}/letters/:id/seal`, () => HttpResponse.json({ ...letter, status: 'sealed' })),
  http.post(`${BASE}/letters/:id/unseal`, () => HttpResponse.json(letter)),
  http.post(`${BASE}/letters/:id/send`, () =>
    HttpResponse.json({ ...letter, status: 'in_transit' }),
  ),
  http.post(`${BASE}/letters/:id/read`, () =>
    HttpResponse.json(
      {
        view: 'incoming',
        id: letter.id,
        status: 'read',
        sender_username: 'boris',
        body: 'Привет',
        wrapper: letter.wrapper,
        delivered_at: '2026-01-05T12:00:00Z',
        read_at: '2026-01-05T12:05:00Z',
      },
      { status: 200 },
    ),
  ),

  http.get(`${BASE}/conversations`, () => HttpResponse.json({ items: [annaChat, selfChat] })),
  http.get(`${BASE}/conversations/:id/letters`, () => HttpResponse.json(feedOf(annaChat))),
  chatSocket.addEventListener('connection', ({ client }) => {
    client.addEventListener('message', (event) => {
      if (event.data === 'ping') client.send(JSON.stringify({ type: 'pong' }))
    })
  }),

  http.get(`${BASE}/world-event`, () => HttpResponse.json({ event: null })),

  http.get(`${BASE}/stamps`, () => HttpResponse.json(stamps)),

  http.get(`${BASE}/blocks`, () => HttpResponse.json([])),
  http.put(`${BASE}/blocks/:username`, () => new HttpResponse(null, { status: 204 })),
  http.delete(`${BASE}/blocks/:username`, () => new HttpResponse(null, { status: 204 })),

  http.get(`${BASE}/friends`, () => HttpResponse.json([friend])),
  http.delete(`${BASE}/friends/:username`, () => new HttpResponse(null, { status: 204 })),
  http.get(`${BASE}/friends/requests/incoming`, () => HttpResponse.json([incomingRequest])),
  http.get(`${BASE}/friends/requests/outgoing`, () => HttpResponse.json([outgoingRequest])),
  http.post(`${BASE}/friends/requests`, () => HttpResponse.json(outgoingRequest, { status: 201 })),
  http.post(`${BASE}/friends/requests/:id/accept`, () =>
    HttpResponse.json({ username: 'boris', friends_since: '2026-01-04T12:00:00Z' }),
  ),
  http.post(`${BASE}/friends/requests/:id/decline`, () => new HttpResponse(null, { status: 204 })),
  http.delete(`${BASE}/friends/requests/:id`, () => new HttpResponse(null, { status: 204 })),
]
