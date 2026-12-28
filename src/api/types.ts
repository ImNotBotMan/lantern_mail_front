/**
 * Формы контракта бэкенда. Единственное место, где они описаны
 * (docs/specs/api-contract.md, спека `module-backend-contract`).
 */

export type LetterStatus = 'draft' | 'sealed' | 'in_transit' | 'delivered' | 'read' | 'cancelled'

export type Relationship = 'none' | 'outgoing_request' | 'incoming_request' | 'friend'

export interface Wrapper {
  postcard_id: number | null
  seal_id: number | null
  stamp_id: number | null
}

/** Событие мира сейчас. Как оно влияет на путь, сервер не раскрывает. */
export interface WorldEvent {
  code: string
  name_ru: string
  name_en: string
  description_ru: string
  description_en: string
}

/** `null` — спокойный период. */
export interface CurrentWorldEvent {
  event: WorldEvent | null
}

/** Событие на доставленном письме: вместо описания — история этого письма. */
export interface LetterWorldEvent {
  code: string
  name_ru: string
  name_en: string
  story_ru: string
  story_en: string
}

/** Письмо глазами отправителя: видно всё, но в пути — день прилёта вместо времени. */
export interface LetterResponse {
  view: 'sender'
  id: string
  status: LetterStatus
  recipient_username: string | null
  body: string
  wrapper: Wrapper
  sender_city: City | null
  recipient_city: City | null
  created_at: string
  sealed_at: string | null
  sent_at: string | null
  /** Момент прилёта. Пока письмо в пути, сервер с событиями мира отдаёт `null` и день. */
  deliver_at: string | null
  /** День прилёта (`YYYY-MM-DD`) — только в пути; сервер до событий мира поля не знает. */
  deliver_on?: string | null
  read_at: string | null
  /** Когда марка письма перешла в коллекцию получателя; null — марки нет, письмо себе или ещё не доставлено. */
  stamp_transferred_at: string | null
  /** Событие, при котором письмо отправили: только у доставленного; `null` — летело спокойно. */
  world_event?: LetterWorldEvent | null
}

/** Письмо в пути глазами получателя: отправитель, обёртка и день прилёта — без текста и времени. */
export interface IncomingLetterPreview {
  view: 'incoming_preview'
  id: string
  status: 'in_transit'
  sender_username: string | null
  wrapper: Wrapper
  sender_city: City | null
  recipient_city: City | null
  /** День прилёта (`YYYY-MM-DD`) в часовом поясе устройства — его сообщает заголовок запроса. */
  deliver_on: string
}

/** Доставленное письмо глазами получателя. */
export interface IncomingLetter {
  view: 'incoming'
  id: string
  status: 'delivered' | 'read'
  sender_username: string | null
  body: string
  wrapper: Wrapper
  sender_city: City | null
  recipient_city: City | null
  delivered_at: string
  read_at: string | null
  /** Марка этого письма уже в коллекции получателя; null — марки не было. */
  stamp_transferred_at: string | null
  /** Событие, при котором письмо отправили: только у доставленного; `null` — летело спокойно. */
  world_event?: LetterWorldEvent | null
}

export type AnyLetter = LetterResponse | IncomingLetter | IncomingLetterPreview
export type IncomingLetterView = IncomingLetter | IncomingLetterPreview

/** Диалог без истории: кто собеседник и можно ли туда писать. */
export interface ConversationSummary {
  id: string
  /** Чат «Себе»: собеседника нет, `peer_username` — null. */
  is_self: boolean
  peer_username: string | null
  /** false — чат заморожен после unfriend: история читается, писать нельзя. */
  can_write: boolean
}

/**
 * Последнее письмо диалога. У чужого летящего письма (`in_transit`) текста нет — `body` пустой,
 * и времени доставки тоже нет.
 */
/**
 * Превью последнего видимого мне письма. `text` — своё письмо или доставленное чужое (тело есть),
 * `in_transit` — чужое ещё летит: ни текста, ни времени доставки контракт не отдаёт.
 */
export type ConversationPreview =
  | { letter_id: string; kind: 'text'; body: string }
  | { letter_id: string; kind: 'in_transit'; body: null }

/** Карточка списка чатов. Порядок списка задаёт сервер: новые вперёд, «Себе» — в конце. */
export interface ConversationCard extends ConversationSummary {
  last_event_at: string
  preview: ConversationPreview
}

export interface ConversationList {
  items: ConversationCard[]
}

/** Страница ленты диалога: письма в тех же формах, что `/letters`, новые вперёд. */
export interface ConversationFeed {
  conversation: ConversationSummary
  items: AnyLetter[]
  /** Непрозрачный курсор для `before`; null — более ранних писем нет. */
  next_cursor: string | null
}

export interface ConversationFeedQuery {
  /** 1–200. */
  limit?: number
  before?: string | null
}

export type LetterEventType = 'letter.sent' | 'letter.delivered' | 'letter.read'

/**
 * Событие realtime-шины `/ws`. Шина не источник правды: событие лишь говорит, что пора
 * перезапросить данные, и может прийти повторно.
 */
export interface LetterEvent {
  type: LetterEventType
  letter_id: string
  /** Обязателен у всех трёх событий: по нему обновляется карточка и лента одного чата. */
  conversation_id: string
  sender_id: number
  recipient_id: number
  at: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: 'bearer'
  expires_in: number
}

export interface RegisterRequest {
  email: string
  password: string
  username: string
}

/** Страна справочника: только страны, в которых есть города. */
export interface Country {
  country_code: string
  name_ru: string
  name_en: string
  city_count: number
}

/** Ответ регистрации: токенов нет, пока адрес не подтверждён (защита от перебора аккаунтов). */
export interface VerificationRequiredResponse {
  email: string
  verification_required: boolean
}

export interface PasswordResetRequest {
  email: string
}

/** Город справочника: названия на двух языках, страна и координаты для расчёта пути. */
export interface City {
  id: number
  name_ru: string
  name_en: string
  country_ru: string
  country_en: string
  /** Код страны ISO 3166-1 alpha-2; ключ шага «страна → город». */
  country_code: string
  latitude: number
  longitude: number
}

export interface UserResponse {
  id: number
  username: string | null
  created_at: string
  city: City | null
  /** Когда город выбран или сменён в последний раз; null — город ещё не выбран. */
  city_changed_at: string | null
}

/** Вариант ответа в анкете: интерес или язык. */
export interface ProfileOption {
  code: string
  name_ru: string
  name_en: string
}

export interface InterestGroup extends ProfileOption {
  interests: ProfileOption[]
}

export interface ProfileOptions {
  interest_groups: InterestGroup[]
  languages: ProfileOption[]
}

/** Что видно на открытке анкеты. Интересы и языки — коды каталога в порядке выбора. */
export interface ProfileCardData {
  /** Полных лет; считает сервер. */
  age: number | null
  interests: string[]
  languages: string[]
  about: string | null
}

/** Анкета друга: даты рождения в ней нет. */
export interface PublicProfile extends ProfileCardData {
  username: string
  /** Город из профиля друга; `null` — не выбран. */
  city: City | null
}

export interface OwnProfile extends ProfileCardData {
  /** `YYYY-MM-DD`; видна только владельцу. */
  birth_date: string | null
  visible_to_friends: boolean
}

/** Меняются только переданные поля; `null` и `[]` очищают. */
export type ProfileUpdate = Partial<Omit<OwnProfile, 'age'>>

export interface LetterCreate {
  recipient_username?: string | null
  body?: string
  postcard_id?: number | null
}

export interface LetterUpdate {
  recipient_username?: string | null
  body?: string
  postcard_id?: number | null
}

export interface LetterSeal {
  seal_id?: number | null
  stamp_id?: number | null
}

/** Марка каталога с остатком текущего пользователя (`GET /stamps`). */
export interface Stamp {
  id: number
  name_ru: string
  name_en: string
  /** Короткое описание вида (пара предложений); одно, на русском — перевода в каталоге нет. */
  description: string
  /** Пока `null` у всех видов: клиент рисует заглушку, а не битую картинку. */
  image_url: string | null
  quantity: number
}

export interface StampGenerationCreate {
  title: string
  /** Что нарисовать. После публикации станет описанием марки — его увидят и получатели. */
  subject: string
}

/** Генерация личной марки глазами автора (`/stamps/generations`). */
export interface StampGeneration {
  id: string
  status: 'pending' | 'done' | 'failed' | 'rejected' | 'published'
  title: string
  subject: string
  /** Черновик или картинка марки; `null` — ещё нет либо неопубликованный черновик удалён. */
  image_url: string | null
  /** Причина для `failed` и `rejected`. */
  error: string | null
  stamp_id: number | null
  created_at: string
  finished_at: string | null
}

export interface GenerationQuota {
  limit: number
  remaining: number
  /** Когда освободится следующая попытка; `null` — свободные есть сейчас. */
  next_available_at: string | null
}

export interface UserSearchResult {
  username: string
  relationship: Relationship
  request_id: string | null
}

export interface Friend {
  username: string
  friends_since: string
}

/** Кого заблокировал текущий пользователь (docs/specs/module-blocks.md). */
export interface BlockedUser {
  username: string
  blocked_at: string
}

export interface IncomingFriendRequest {
  id: string
  sender_username: string
  created_at: string
}

export interface OutgoingFriendRequest {
  id: string
  recipient_username: string
  created_at: string
}

/** Коды ошибок домена и сервисов бэкенда (поле `error` в теле ответа). */
export type ApiErrorCode =
  | 'not_authenticated'
  | 'invalid_credentials'
  | 'invalid_refresh_token'
  | 'invalid_token'
  | 'email_not_verified'
  | 'email_registered'
  | 'identity_unavailable'
  | 'forbidden'
  | 'not_found'
  | 'user_not_found'
  | 'friend_request_not_found'
  | 'email_taken'
  | 'username_taken'
  | 'username_required'
  | 'username_already_set'
  | 'not_friends'
  | 'already_friends'
  | 'friend_request_exists'
  | 'incoming_friend_request_exists'
  | 'friend_request_not_pending'
  | 'self_friend_request'
  | 'recipient_not_found'
  | 'friend_request_to_self'
  | 'invalid_state'
  | 'letter_empty'
  | 'recipient_missing'
  | 'city_not_found'
  | 'city_change_too_soon'
  | 'sender_city_missing'
  | 'recipient_city_missing'
  | 'not_enough_stamps'
  | 'stamp_not_found'
  | 'generation_unavailable'
  | 'generation_busy'
  | 'generation_quota_exceeded'
  | 'generation_in_progress'
  | 'generation_not_found'
  | 'generation_not_ready'
  | 'invalid_interests'
  | 'invalid_languages'
  | 'about_too_long'
  | 'invalid_birth_date'
  | 'validation_error'

/** Коды, которые порождает сам клиент: сервер их не присылает. */
export type ClientErrorCode = 'network_error' | 'server_error' | 'unknown'

export interface ErrorBody {
  error: string
  message: string
  details?: unknown
}
