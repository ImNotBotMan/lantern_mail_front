import type { AnyLetter } from '../../api'

/**
 * Доставлено мне и ещё не прочитано. Письмо самому себе сервер отдаёт в форме отправителя,
 * поэтому получателя в ней узнаём по имени. Чужое прочтение своих писем сюда не попадает.
 */
export function isUnreadByMe(letter: AnyLetter, myUsername: string | null | undefined): boolean {
  if (letter.status !== 'delivered') return false
  if (letter.view === 'incoming') return true
  return letter.view === 'sender' && !!myUsername && letter.recipient_username === myUsername
}
