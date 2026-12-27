/** Длиннее строка не бывает ни на одном экране, а озвучивать её целиком скринридеру незачем. */
const MAX_LENGTH = 120

/**
 * Первая строка письма для непрочитанного: остальное человек увидит, когда откроет письмо.
 * По ширине экрана её дообрезает CSS.
 */
export function firstLine(body: string): string {
  const text = body.trim()
  const [line = ''] = text.split(/\r?\n/, 1)
  const shown = line.trimEnd()

  if (shown.length > MAX_LENGTH) {
    const cut = shown.slice(0, MAX_LENGTH)
    const lastSpace = cut.lastIndexOf(' ')
    return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
  }
  return shown.length < text.length ? `${shown}…` : shown
}
