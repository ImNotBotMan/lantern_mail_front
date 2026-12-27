/**
 * Дата в текущей локали через `Intl`: формат не собирается руками
 * (docs/specs/module-front-i18n-ui.md). По умолчанию — длинный стиль с месяцем.
 */
export function formatDate(
  value: string,
  language: string,
  dateStyle: Intl.DateTimeFormatOptions['dateStyle'] = 'long',
): string {
  return new Intl.DateTimeFormat(language, { dateStyle }).format(new Date(value))
}

/** День без времени (`YYYY-MM-DD`) — полночь этого дня здесь, а не в UTC, как разобрал бы `Date`. */
export function dayStart(day: string): string {
  return `${day}T00:00:00`
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/**
 * Дата рядом с сегодняшним днём — словом («вчера», «сегодня», «завтра»), остальные — числом
 * и месяцем, с годом только если он другой. С `withTime` к ней добавляется время.
 */
export function formatNearDate(
  value: string,
  language: string,
  now: number,
  withTime = false,
): string {
  const date = new Date(value)
  // Округление гасит час перевода часов: сутки бывают и по 23, и по 25 часов.
  const days = Math.round((startOfDay(date) - startOfDay(new Date(now))) / DAY)
  const day =
    Math.abs(days) <= 1
      ? new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(days, 'day')
      : new Intl.DateTimeFormat(language, {
          day: 'numeric',
          month: 'short',
          year: date.getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric',
        }).format(date)

  if (!withTime) return day
  return `${day}, ${new Intl.DateTimeFormat(language, { timeStyle: 'short' }).format(date)}`
}

/** Сколько осталось, одной единицей: «3 дн.», «11 ч», «25 мин». `null` — момент уже настал. */
export function formatRemaining(value: string, language: string, now: number): string | null {
  const left = new Date(value).getTime() - now
  if (left <= 0) return null

  const [amount, unit] =
    left >= 2 * DAY
      ? [left / DAY, 'day']
      : left >= HOUR
        ? [left / HOUR, 'hour']
        : [Math.max(1, left / MINUTE), 'minute']

  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: 0,
  }).format(amount)
}
