import { describe, expect, it } from 'vitest'

import { firstLine } from './firstLine'

describe('первая строка письма', () => {
  it('короткое письмо в одну строку — как есть', () => {
    expect(firstLine('  Привет!\n')).toBe('Привет!')
  })

  it('остальные строки скрывает за многоточием, пустые в начале пропускает', () => {
    expect(firstLine('\n\nДорогой друг!\r\n\r\nСекрет')).toBe('Дорогой друг!…')
  })

  it('длинный абзац без переносов режет по слову', () => {
    const line = firstLine('слово '.repeat(100))
    expect(line).toMatch(/слово…$/)
    expect(line.length).toBeLessThanOrEqual(121)
  })
})
