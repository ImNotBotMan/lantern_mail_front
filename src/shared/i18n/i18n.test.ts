import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { persistLanguage, resolveLanguage, resources } from './index'

function keyPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  )
}

/** Формы множественного числа схлопываются в один ключ: их набор у языков разный. */
function collapsePlurals(keys: string[]): string[] {
  return keys.map((key) => key.replace(/_(zero|one|two|few|many|other)$/, '_plural'))
}

describe('словари', () => {
  it.each(Object.keys(resources.ru))('набор ключей %s совпадает в ru и en', (namespace) => {
    const ru = [
      ...new Set(collapsePlurals(keyPaths(resources.ru[namespace as keyof typeof resources.ru]))),
    ].sort()
    const en = [
      ...new Set(collapsePlurals(keyPaths(resources.en[namespace as keyof typeof resources.en]))),
    ].sort()
    expect(en).toEqual(ru)
  })
})

describe('язык по умолчанию', () => {
  const initialLang = document.documentElement.lang

  /** Языки устройства задаёт тест: локаль машины на результат не влияет. */
  function setDevice(languages: string[], language = languages[0] ?? '') {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(language)
  }

  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    document.documentElement.lang = initialLang
  })

  it.each([
    [['ru-RU'], 'ru'],
    [['ru', 'en-US'], 'ru'],
    [['RU'], 'ru'],
    [['ru_RU'], 'ru'],
    [['en-US'], 'en'],
    [['en-GB', 'ru-RU'], 'en'],
    [['de-DE'], 'en'],
    [['de-DE', 'ru-RU'], 'en'],
  ])('устройство %j — %s', (languages, expected) => {
    setDevice(languages)
    expect(resolveLanguage()).toBe(expected)
  })

  it('без списка предпочтений берётся navigator.language', () => {
    setDevice([], 'ru-RU')
    expect(resolveLanguage()).toBe('ru')
  })

  it('язык устройства не сохраняется, и его смена подхватывается', () => {
    setDevice(['en-US'])
    expect(resolveLanguage()).toBe('en')
    expect(localStorage).toHaveLength(0)

    setDevice(['ru-RU'])
    expect(resolveLanguage()).toBe('ru')
  })

  it('явный выбор важнее языка устройства', () => {
    setDevice(['en-US'])
    persistLanguage('ru')
    expect(resolveLanguage()).toBe('ru')
  })

  it('неизвестное сохранённое значение не мешает языку устройства', () => {
    setDevice(['ru-RU'])
    localStorage.setItem('lantern.language', 'xx')
    expect(resolveLanguage()).toBe('ru')
  })
})
