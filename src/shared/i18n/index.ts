import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import enAuth from './locales/en/auth.json'
import enBlocks from './locales/en/blocks.json'
import enChats from './locales/en/chats.json'
import enCity from './locales/en/city.json'
import enCommon from './locales/en/common.json'
import enDesk from './locales/en/desk.json'
import enErrors from './locales/en/errors.json'
import enFriends from './locales/en/friends.json'
import enLetters from './locales/en/letters.json'
import enProfile from './locales/en/profile.json'
import enStamps from './locales/en/stamps.json'
import ruAuth from './locales/ru/auth.json'
import ruBlocks from './locales/ru/blocks.json'
import ruChats from './locales/ru/chats.json'
import ruCity from './locales/ru/city.json'
import ruCommon from './locales/ru/common.json'
import ruDesk from './locales/ru/desk.json'
import ruErrors from './locales/ru/errors.json'
import ruFriends from './locales/ru/friends.json'
import ruLetters from './locales/ru/letters.json'
import ruProfile from './locales/ru/profile.json'
import ruStamps from './locales/ru/stamps.json'

export const SUPPORTED_LANGUAGES = ['ru', 'en'] as const

export type Language = (typeof SUPPORTED_LANGUAGES)[number]

const STORAGE_KEY = 'lantern.language'

export const NAMESPACES = [
  'common',
  'auth',
  'desk',
  'letters',
  'chats',
  'friends',
  'city',
  'errors',
  'stamps',
  'profile',
  'blocks',
] as const

export const resources = {
  ru: {
    common: ruCommon,
    auth: ruAuth,
    desk: ruDesk,
    letters: ruLetters,
    chats: ruChats,
    friends: ruFriends,
    city: ruCity,
    errors: ruErrors,
    stamps: ruStamps,
    profile: ruProfile,
    blocks: ruBlocks,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    desk: enDesk,
    letters: enLetters,
    chats: enChats,
    friends: enFriends,
    city: enCity,
    errors: enErrors,
    stamps: enStamps,
    profile: enProfile,
    blocks: enBlocks,
  },
} as const

function isSupported(value: string | null | undefined): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language)
}

/**
 * localStorage может отсутствовать или быть недоступным (приватный режим, тесты, SSR).
 * Язык — не критичное состояние: без хранилища просто берём язык браузера.
 */
function readStoredLanguage(): string | null {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null
  } catch {
    return null
  }
}

function storeLanguage(language: Language): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, language)
  } catch {
    // Записать некуда — выбор проживёт до перезагрузки страницы.
  }
}

/** Язык самого устройства — первый в списке предпочтений; `ru-RU`, `RU` и `ru_RU` — это `ru`. */
function deviceLanguage(): string | undefined {
  const { languages, language } = globalThis.navigator ?? {}
  return (languages?.[0] ?? language)?.toLowerCase().replace(/[-_].*$/, '')
}

/**
 * Сохранённый выбор пользователя, иначе русский на русском устройстве, иначе английский.
 * Язык устройства не сохраняется: сменят его на устройстве — сменится и здесь.
 */
export function resolveLanguage(): Language {
  const saved = readStoredLanguage()
  if (isSupported(saved)) return saved

  return deviceLanguage() === 'ru' ? 'ru' : 'en'
}

/** Только для явного выбора в переключателе: сохранённый язык важнее языка устройства. */
export function persistLanguage(language: Language): void {
  storeLanguage(language)
  document.documentElement.lang = language
}

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveLanguage(),
  fallbackLng: 'en',
  ns: [...NAMESPACES],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  returnNull: false,
})

document.documentElement.lang = i18n.language

export default i18n
