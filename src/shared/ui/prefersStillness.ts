/** Человек попросил систему «уменьшить движение»: анимации не запускаем. */
export function prefersStillness(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
