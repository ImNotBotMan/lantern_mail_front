/**
 * Последняя генерация, которую ещё не забрали. Списка «мои генерации» у API нет, поэтому
 * помнит браузер: человек может уйти, пока марка рисуется, и вернуться с экрана «Марки».
 * Ключ — свой у каждого пользователя: на общем компьютере чужая марка не нужна.
 */
const key = (userId: number | string) => `lantern.stampGeneration.${userId}`

export function readLastGeneration(userId: number | string): string | null {
  try {
    return globalThis.localStorage?.getItem(key(userId)) ?? null
  } catch {
    return null
  }
}

export function rememberGeneration(userId: number | string, id: string): void {
  try {
    globalThis.localStorage?.setItem(key(userId), id)
  } catch {
    // Записать некуда — марка останется доступна по своему адресу.
  }
}

/** Забывает только указанную: другую вкладка могла начать позже. */
export function forgetGeneration(userId: number | string, id: string): void {
  if (readLastGeneration(userId) !== id) return
  try {
    globalThis.localStorage?.removeItem(key(userId))
  } catch {
    // Не удалилось — запись перепишет следующая генерация.
  }
}
