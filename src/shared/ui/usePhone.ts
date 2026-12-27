import { useSyncExternalStore } from 'react'

/** Та же граница, что в `@media (max-width: 640px)` CSS-модулей: менять вместе. */
const PHONE = '(max-width: 640px)'

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia?.(PHONE)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

/**
 * Телефон ли это по ширине. Нужен там, где меняется состав или порядок элементов: спрятанный
 * стилями дубль путал бы скринридер и клавиатуру. Вид одного и того же элемента — дело CSS.
 */
export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(PHONE).matches ?? false)
}
