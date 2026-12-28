import type { ProfileOption } from '../../api'

/** Название варианта на языке интерфейса: каталог хранит оба, переводить нечего. */
export function optionName(option: ProfileOption, language: string): string {
  return language === 'en' ? option.name_en : option.name_ru
}
