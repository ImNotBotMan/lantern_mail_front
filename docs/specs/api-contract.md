---
id: module-backend-contract
type: module-design
title: Контракт бэкенда, который потребляет веб-клиент
status: active
tags: [contract, api]
---

# Контракт бэкенда

## Responsibility

**Ответственность:** единственная запись того, что веб-клиент ждёт от API: эндпоинты,
формы запросов и ответов, коды ошибок, правила токенов. Код клиента и `module-front-api-client`
ссылаются сюда, а не на `/docs` бэкенда и не на примеры в README.

**Кому принадлежит:** бэкенду. Здесь — снимок того, что бэкенд обязан отдавать
(конституция, Статья 7). Расхождение с работающим API — баг, а не повод обойти контракт
на клиенте.

## Boundary

- Источник форм: `docs/friends.md` (друзья и поиск — целевой дизайн), `docs/letter-lifecycle.md`
  (письма), `docs/conversations.md` (чаты и realtime-канал), `docs/specs/module-api.md`,
  `module-events` и `module-auth` бэкенда (авторизация, ошибки).
- Не описывает: реализацию бэкенда, схему БД, воркер, push.
- Не описывает: как клиент хранит ответы и что рисует — это `architecture` и модули.

## Состояние бэкенда

Контракт описывает **целевое** состояние, согласованное с пользователем: источник правды
по друзьям — `docs/friends.md` в корне монорепозитория.

Бэкенд приведён к этому контракту (PR #4, коммит `3258687`, влит в `main` 2026-11-06).
Формы и коды ниже сверены с живым `/openapi.json` и кодом `backend/app/api/*`; проверки,
не требующие базы, подтверждены живыми запросами: `q` короче 3 символов — 422,
`friend_request_to_self` и `recipient_not_found` — 422, тело заявки принимает только
`recipient_username`.

Чаты и realtime-канал выкачены в `main` монорепо (PR #13, #14); формы и подача событий
сверены с `docs/conversations.md`, схемами `backend/app/schemas/conversations.py` и ответами
автора бэкенда. Практические следствия: `preview` есть всегда, `preview.body: null` — только
у летящего; `conversation_id` обязателен у всех трёх событий (README-абзац про `null`
у `letter.read` из контракта убран); живой сокет не закрывается при истечении токена.

Каталог марок и запечатывание с маркой выкачены в `main` монорепо (PR #8): `GET /stamps`,
`stamp_id` в теле `/seal`, одноразовое списание при запечатывании и возврат при распечатке.
Формы и коды сверены с `backend/app/api/stamps.py`, `backend/app/schemas/stamps.py` и
`backend/app/services/letters.py`.

Ветка бэкенда `feat-letter-stamps` (ещё не в `main`) добавляет `description` в `Stamp`,
`stamp_transferred_at` в `LetterResponse` и `IncomingLetter` (переход марки получателю при
доставке) и урезает стартовый набор до 1 штуки каждого вида. Ей нужны ревизии Alembic
`b6e91f04a2c8` и `9d4c1b7a03f5` (`uv run alembic upgrade head`): без них `GET /stamps` и все
ответы с письмами — 500.

Города требуют ревизии Alembic `c9e4f7a12b58` (`uv run alembic upgrade head`): без неё
`/cities` и `PATCH /users/me` отвечают 500, а письма — 500 вместо отправки.

Ответы, читающие таблицу `friendships` (`/friends`, `/friends/requests/*`, `/users/search`
с непустым результатом), требуют ревизии Alembic `b7d3e2a91c04` (`uv run alembic upgrade head`):
на прежней ревизии код уже новый, а схема таблицы старая, и такие запросы отвечают 500.
Ошибки друзей после миграции — по таблице ниже, включая `incoming_friend_request_exists`,
`friend_request_not_pending` и `forbidden`.

`/blocks`, `/users/search` и `POST /friends/requests` требуют ревизии Alembic `d4a7e1c93b26`
(таблица `user_blocks`): без неё они отвечают 500.

Авторизация сверена с живым `/openapi.json` и `backend/app/api/auth.py`: регистрация — 202
`VerificationRequiredResponse` без токенов, сброс пароля — 204 на любой адрес (живая проверка:
неизвестный адрес — 204, невалидный — 422 `validation_error`), недоступный Firebase — 502
`identity_unavailable` (`app/services/errors.py`).

## Общие правила

- База: `VITE_API_BASE_URL` (по умолчанию `/api`). В разработке `/api` проксируется Vite на
  `http://localhost:8000`, поэтому браузер видит один origin и CORS для локальной работы не
  нужен. Для прод-сборки адрес задаётся переменной окружения.
- Авторизация: `Authorization: Bearer <access_token>`. Без действующего токена — 401.
- Тело ответа — JSON. Тело ошибки всегда `{ "error": "<код>", "message": "..." }`,
  у `validation_error` дополнительно `details`.
- Даты — ISO 8601 с зоной (`timestamptz`). Идентификаторы писем — UUID-строки.
- CORS настроен на бэкенде: `CORSMiddleware`, `allow_origins` из переменной `CORS_ORIGINS`
  (по умолчанию `http://localhost:5173`), разрешённые заголовки — `Authorization` и
  `Content-Type`, без credentials (клиент шлёт `Bearer`, cookie не используются).
  Прод-сборка с другого origin работает, если его origin добавить в `CORS_ORIGINS`.

## Токены

| Токен | Формат | Срок | Где живёт |
|---|---|---|---|
| `access_token` | JWT, HS256 | 15 минут | только в памяти клиента |
| `refresh_token` | opaque-строка | 30 дней | `localStorage` клиента |

`TokenResponse`: `{ access_token, refresh_token, token_type: "bearer", expires_in }`.

- Каждый `/auth/refresh` выдаёт **новую пару** и отзывает предъявленный refresh-токен.
- Повторное предъявление отозванного токена сервер считает кражей и отзывает всю цепочку
  сессии (`family_id`): все выданные в ней refresh-токены перестают работать.
- `/auth/logout` отзывает текущий refresh-токен, `/auth/logout-all` — все сессии пользователя.

## Эндпоинты

### Авторизация и профиль

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `POST /auth/register` | JSON `{ email, password, username }` — `username` 3–32, `[a-z0-9_]`, пароль 8–128 | 202 `VerificationRequiredResponse` |
| `POST /auth/password/reset` | JSON `{ email }` | 204 — всегда, для любого адреса |
| `POST /auth/login` | **form-encoded** (`application/x-www-form-urlencoded`): `username` = email, `password` | 200 `TokenResponse` |
| `POST /auth/refresh` | JSON `{ refresh_token }` | 200 `TokenResponse` (новая пара) |
| `POST /auth/logout` | JSON `{ refresh_token }` | 204 |
| `POST /auth/logout-all` | — (нужен access-токен) | 204 |
| `GET /users/me` | — | 200 `UserResponse` |
| `PATCH /users/me` | JSON `{ city_id }` (только город; лишнее поле — 422) | 200 `UserResponse` |
| `GET /cities` | — ? `country=XX` | 200 `City[]` — с фильтром города одной страны, без него весь справочник по алфавиту |
| `GET /countries` | — | 200 `Country[]` — страны, в которых есть города справочника |

**Анкета.** Правила — `docs/profile.md` монорепозитория.

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /profile-options` | — | 200 `ProfileOptions` |
| `GET /users/me/profile` | — | 200 `OwnProfile`; незаполненная — с пустыми полями |
| `PATCH /users/me/profile` | JSON, хотя бы одно из `{ interests, languages, about, birth_date, visible_to_friends }` | 200 `OwnProfile` |
| `GET /users/{username}/profile` | — | 200 `PublicProfile`; закрытая, пустая и чужая без дружбы — 404 |

```
ProfileOption  { code, name_ru, name_en }
ProfileOptions { interest_groups: (ProfileOption & { interests: ProfileOption[] })[], languages: ProfileOption[] }
PublicProfile  { username, city: City | null, age | null, interests: code[], languages: code[], about | null }
OwnProfile     { age | null, birth_date | null, interests, languages, about | null, visible_to_friends }
```

`[]` очищает список, `null` — «О себе» и дату рождения; поле, которого нет в запросе, не меняется.

Логин — единственный эндпоинт с form-encoded телом (так его отдаёт `OAuth2PasswordRequestForm`);
остальные — JSON.

```
VerificationRequiredResponse { email, verification_required: true }
UserResponse  { id, username | null, created_at, city: City | null, city_changed_at | null }
City          { id, name_ru, name_en, country_ru, country_en, country_code, latitude, longitude }
Country       { country_code, name_ru, name_en, city_count }
```

**Регистрация токенов не выдаёт.** `POST /auth/register` заводит аккаунт и отвечает 202
`VerificationRequiredResponse`: пароли и внешние идентичности хранит Firebase, а адрес сначала
подтверждают письмом. Пока адрес не подтверждён, `/auth/login` отвечает 403 `email_not_verified`
и повторно отправляет письмо; письмо подтверждения и страницу смены пароля рисует Firebase —
клиент их не рисует.

**Сброс пароля не раскрывает аккаунты.** `POST /auth/password/reset` отвечает 204 без тела и
для существующего, и для неизвестного адреса — различить их по ответу нельзя. 422
`validation_error` — адрес не проходит формат. 502 `identity_unavailable` — Firebase недоступен:
письмо не ушло, и показывать «письмо отправлено» нельзя.

`city_changed_at` — когда город выбран или сменён в последний раз; от него клиент
считает, с какой даты смена снова доступна. `null` в `city` — город ещё не выбран.

`country_code` — код страны ISO 3166-1 alpha-2; им же фильтруется `GET /cities` и
идентифицируется страна в `GET /countries` — названия стран клиенту нужны только для показа.
Выбор города двухшаговый: клиент спрашивает страны, затем города выбранной страны;
весь справочник целиком клиент не запрашивает — городов в нём сотни.

### Письма

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `POST /letters` | `{ recipient_username?, body? = "", postcard_id? }` | 201 `LetterResponse` |
| `GET /letters/sent` | — | 200 `LetterResponse[]` |
| `GET /letters/inbox` | — | 200 `(IncomingLetter \| IncomingLetterPreview)[]` |
| `GET /letters/{id}` | — | 200 `LetterResponse \| IncomingLetter \| IncomingLetterPreview`, форма — по полю `view` |
| `PATCH /letters/{id}` | `{ recipient_username?, body?, postcard_id? }` (только переданные поля; `null` у получателя/открытки — «убрать») | 200 `LetterResponse` |
| `DELETE /letters/{id}` | — | 204 |
| `POST /letters/{id}/seal` | `{ seal_id?, stamp_id? }` | 200 `LetterResponse` |
| `POST /letters/{id}/unseal` | — | 200 `LetterResponse` |
| `POST /letters/{id}/send` | — | 200 `LetterResponse` |
| `POST /letters/{id}/read` | — | 200 `IncomingLetter` |

Три формы письма различаются полем `view`:

```
LetterResponse            view: "sender"            — всё: текст, обёртка, все даты
IncomingLetterPreview     view: "incoming_preview"  — status: "in_transit", sender_username, wrapper
IncomingLetter            view: "incoming"          — status: "delivered" | "read", текст, delivered_at, read_at
```

`LetterResponse`: `{ view, id, status, recipient_username | null, body, wrapper, sender_city | null,
recipient_city | null, created_at, sealed_at | null, sent_at | null, deliver_at | null, read_at | null, stamp_transferred_at | null }`.
`IncomingLetter`: `{ view, id, status, sender_username | null, body, wrapper, sender_city | null,
recipient_city | null, delivered_at, read_at | null, stamp_transferred_at | null }`.
`IncomingLetterPreview`: `{ view, id, status: "in_transit", sender_username | null, wrapper,
sender_city | null, recipient_city | null, deliver_on }`.

`sender_city` / `recipient_city` — **снимок** городов на момент отправки: у черновика и
запечатанного письма их нет, у летящего и доставленного — есть, если оба пользователя выбрали
город. Смена города после отправки путь уже летящего письма не меняет.
`wrapper`: `{ postcard_id | null, seal_id | null, stamp_id | null }`.

`status` ∈ `draft | sealed | in_transit | delivered | read | cancelled`. Статус вычисляется
сервером на момент ответа; клиент его не считает. `deliver_at` получателю не отдаётся:
в конверте только день прилёта `deliver_on` (`YYYY-MM-DD`). День считает сервер в поясе из
заголовка `X-Time-Zone` (имя IANA, клиент шлёт его с каждым запросом; без него — UTC).

`postcard_id` / `seal_id` — идентификаторы ещё не созданного каталога печатей и открыток:
сервер их не проверяет, каталога нет. `stamp_id` — марка из каталога, и её сервер проверяет:
не из каталога — 422 `stamp_not_found`, остаток нулевой — 409 `not_enough_stamps`.
Марка одноразовая: успешное запечатывание списывает одну штуку, `unseal` возвращает её
(как и удаление запечатанного письма и отмена летящего).

`stamp_transferred_at` — когда марка доставленного письма ушла в коллекцию получателя (+1 в его
`GET /stamps`); на письме марка остаётся видна. `null` — марки не было, письмо самому себе или
доставки ещё не было. В `IncomingLetterPreview` поля нет. Марок в системе от этого не
становится больше: штука списана у отправителя при запечатывании.

### Событие мира

Правила — `docs/world-events.md` монорепо. Формы сверены с живым сервером (NIK-35).
Сервер до событий мира отвечает на `/world-event` 404 — сайт работает и с ним.

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /world-event` | — | 200 `{ event: WorldEvent \| null }` |

```
WorldEvent        { code, name_ru, name_en, description_ru, description_en }
LetterWorldEvent  { code, name_ru, name_en, story_ru, story_en }
```

`null` — спокойный период. Доставленное письмо (`LetterResponse`, `IncomingLetter`) несёт
`world_event: LetterWorldEvent | null`. Пока письмо в пути, отправителю вместо `deliver_at`
приходит `deliver_on`; после доставки — наоборот.

### Марки

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /stamps` | — | 200 `Stamp[]` |

```
Stamp  { id, name_ru, name_en, description, image_url | null, quantity }
```

Отдаётся **весь каталог** сразу с остатками текущего пользователя: каталог общий, остатки
личные. Виды с `quantity: 0` тоже в ответе — прятать их или помечать «закончилось» решает
клиент. `image_url` сейчас `null` у всех видов (заглушка — дело клиента). `description` —
короткое описание вида (пара предложений), одно, без перевода: колонки `_ru`/`_en` у него нет.
Стартовый набор — 1 штука каждого вида; дальше коллекция пополняется марками доставленных
писем от других (`stamp_transferred_at`) и своими, нарисованными на заказ.

**Своя марка.** Формы сверены с `backend/app/schemas/stamps.py` и `api/stamp_generations.py`
в `main` монорепо; коды отказов — в «Коды ошибок».

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /stamps/generations/quota` | — | 200 `{ limit, remaining, next_available_at \| null }` |
| `POST /stamps/generations` | `{ title, subject }` | 202 `StampGeneration` (`pending`) |
| `GET /stamps/generations/{id}` | — | 200 `StampGeneration` |
| `POST /stamps/generations/{id}/publish` | — | 200 `Stamp`; повтор возвращает ту же |

```
StampGeneration  { id, status: pending | done | failed | rejected | published, title, subject,
                   image_url | null, error | null, stamp_id | null, created_at, finished_at | null }
```

`title` — 1–64 символа, `subject` — 3–300, пробелы по краям сервер обрезает до проверки. `error`:
`content_rejected`, `provider_error`, `bad_image`, `storage_error`, `unavailable`, `timeout`.
`done` без `image_url` — черновик старше недели удалён. Списка «мои генерации» API не даёт.

### Чаты

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /conversations` | — | 200 `{ items: ConversationCard[] }` |
| `GET /conversations/{id}/letters` | — (`?limit` 1–200, по умолчанию 50; `?before` — курсор) | 200 `ConversationFeed` |

```
ConversationCard   { id, is_self, peer_username | null, can_write, last_event_at,
                     preview: ConversationPreview }
ConversationPreview text:        { letter_id, kind: "text", body }
                    in_transit:  { letter_id, kind: "in_transit", body: null }
ConversationFeed   { conversation: { id, is_self, peer_username | null, can_write },
                     items: (LetterResponse | IncomingLetter | IncomingLetterPreview)[],
                     next_cursor | null }
```

- Чат — диалог пары участников (письма принадлежат ему по совпадению пары), поэтому список
  отдаётся целиком, без пагинации. Порядок задаёт сервер: по `last_event_at` новые вперёд,
  чат «Себе» — в конце. В чате «Себе» автор — получатель: письма приходят в формах
  `incoming_preview` / `incoming`. Момент письма в ленте: своё — `sent_at`, чужое — `deliver_at`.
- `peer_username` у чата «Себе» — `null`; `can_write: false` после удаления из друзей: история
  читается, писать нельзя.
- `preview` есть всегда: чат без видимых мне писем в список не попадает. `preview.body`
  `null` — ровно у `kind: "in_transit"`: у чужого летящего письма ни текста, ни времени
  доставки контракт не отдаёт (как и в `IncomingLetterPreview`).
- Лента отдаёт письма в тех же трёх формах, что `/letters` (`поле view`), новые вперёд;
  `next_cursor` — непрозрачная строка, передаётся обратно в `before`, `null` — страниц больше нет.
  Не-участник чата получает 404 `not_found`: для него чата не существует.
- Счётчика непрочитанных в API нет (определение согласовано: доставленное мне письмо без `read_at`).

### Realtime-канал чатов (WebSocket)

`WS /ws?token=<access_token>` — браузерный сокет без заголовков, поэтому токен идёт в query.
Push (FCM) остаётся каналом для фонового режима, веб получает события только пока вкладка открыта.

```
letter.sent | letter.delivered | letter.read →
{ type, letter_id, conversation_id, sender_id, recipient_id, at }
```

- Сервер **принимает соединение и сразу закрывает** его кодом **4401**, если токен не передан,
  невалиден или просрочен. Токен проверяется только при подключении: живое соединение
  переживает истечение access-токена.
- Клиент отправляет только `"ping"`, получает `{"type": "pong"}` (keepalive); запись идёт по HTTP.
- Событие получают оба участника пары; клиент решает, что обновить. `letter.sent` — письмо
  отправлено, `letter.delivered` — долетело, `letter.read` — прочитано.
- `conversation_id` обязателен у всех трёх событий: `letter.read` публикует его так же, как
  отправка, — через общий get-or-create диалога пары. WS-эндпоинт умеет достроить id по паре
  (кэш на время соединения), но это страховка для внутренних `None`, а не часть контракта:
  клиенту id приходит всегда, и по нему обновляется один чат.
- Шина — не источник правды: события могут дублироваться (ретраи sweep), оффлайн-клиент их не
  получает. Состояние всегда догоняется `GET /conversations` и лентой.

### Друзья и поиск

| Метод и путь | Тело запроса | Успех |
|---|---|---|
| `GET /users/search?q=` | — (`q`: 3–32, `[a-z0-9_]`; клиент приводит к нижнему регистру) | 200 `UserSearchResult[]`, максимум 20, сортировка по `username` |
| `GET /friends` | — | 200 `Friend[]` |
| `DELETE /friends/{username}` | — | 204 |
| `POST /friends/requests` | `{ recipient_username }` | 201 `OutgoingFriendRequest` |
| `GET /friends/requests/incoming` | — | 200 `IncomingFriendRequest[]` |
| `GET /friends/requests/outgoing` | — | 200 `OutgoingFriendRequest[]` |
| `POST /friends/requests/{id}/accept` | — | 200 `Friend` |
| `POST /friends/requests/{id}/decline` | — | 204 |
| `DELETE /friends/requests/{id}` | — | 204 (отозвать свою заявку) |
| `GET /blocks` | — | 200 `BlockedUser[]`, сначала новые |
| `PUT /blocks/{username}` | — | 204; повтор безвреден |
| `DELETE /blocks/{username}` | — | 204 (снять свою блокировку; её нет — 404) |

```
Friend                  { username, friends_since }            // friends_since = accepted_at
IncomingFriendRequest   { id, sender_username, created_at }
OutgoingFriendRequest   { id, recipient_username, created_at }
BlockedUser             { username, blocked_at }
UserSearchResult        { username, relationship, request_id | null }
```

`relationship` ∈ `none | outgoing_request | incoming_request | friend`. `request_id` заполнен
только у `outgoing_request` и `incoming_request`. Список заявок сортируется новыми вперёд,
друзья — по `username`. Пагинации нет.

`GET /users/search` — только начало `username`, ищет сервер; `_` экранируется на сервере.

### Устройства (не используются веб-клиентом в первом билде)

`POST /devices` `{ token, platform: "ios" | "android" | "web" }` — upsert, `DELETE /devices/{id}`.
Существуют, потому что уже есть на бэкенде и понадобятся для web push; в первом билде
клиент к ним не обращается.

## Коды ошибок

`{ "error": "<код>", "message": "..." }`. Клиент переводит код в текст; `message`
показывается, только если для кода нет перевода.

| HTTP | Коды |
|---|---|
| 401 | `not_authenticated`, `invalid_credentials`, `invalid_refresh_token`, `invalid_token` |
| 403 | `forbidden`, `email_not_verified` |
| 404 | `not_found`, `user_not_found`, `friend_request_not_found`, `generation_not_found` |
| 409 | `email_taken`, `email_registered`, `username_taken`, `username_already_set`, `not_friends`, `already_friends`, `friend_request_exists`, `incoming_friend_request_exists`, `friend_request_not_pending`, `invalid_state`, `letter_empty`, `recipient_missing`, `city_change_too_soon`, `sender_city_missing`, `recipient_city_missing`, `not_enough_stamps`, `generation_in_progress`, `generation_not_ready` |
| 422 | `recipient_not_found`, `friend_request_to_self`, `city_not_found`, `stamp_not_found`, `invalid_interests`, `invalid_languages`, `about_too_long`, `invalid_birth_date`, `validation_error` (с `details`) |
| 429 | `generation_quota_exceeded` |
| 503 | `generation_unavailable` (выключена), `generation_busy` (дневной предел расходов) |
| 502 | `identity_unavailable` — Firebase недоступен (вход, регистрация, сброс пароля) |

`invalid_refresh_token` на `/auth/refresh` означает, что сессия закрыта (истекла или
украдена) — это единственный ответ, по которому клиент разлогинивается.

## Правила, которые клиент получает от сервера, а не выводит сам

- Можно ли отправить письмо этому пользователю: `send` возвращает `not_friends` (409),
  если получатель не взаимный друг и не сам отправитель. Клиент показывает ошибку, но не заменяет
  проверку своей.
- Видимость письма: приходится на три формы ответа (`view`) — клиент отображает форму,
  а не решает, что скрыть.
- Допустимость действия: сервер отвечает 409 `invalid_state`, если переход недопустим
  в текущем статусе.
- Существование чата и право писать: не-участник получает 404 `not_found`, `can_write: false`
  после удаления из друзей. Клиент рисует диалог по этим полям, а не по своему списку друзей.
- Город обязателен для отправки: `send` без города у отправителя — 409 `sender_city_missing`,
  без города у получателя — 409 `recipient_city_missing`. Клиент ведёт на шаг выбора города,
  но решает это не он: отказ приходит от сервера.
- Смена города — не чаще раза в неделю от `city_changed_at`; повторная отправка того же
  города — успех без изменения даты. Нарушение — 409 `city_change_too_soon`; клиент показывает лимит
  заранее, но ответ сервера всё равно показывает.
- Хватает ли марок: `quantity` в каталоге — подсказка для выбора, а решает сервер
  (409 `not_enough_stamps`, 422 `stamp_not_found`). Остаток мог измениться между открытием
  диалога и подтверждением, поэтому клиент показывает отказ, а не считает сам.
- Какой город или марку назвать на языке интерфейса, клиент решает сам: справочник отдаёт
  обе колонки.
