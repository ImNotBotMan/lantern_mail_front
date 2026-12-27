import type { IncomingLetter, IncomingLetterView, LetterResponse } from '../../api'
import { dayStart } from '../../shared/i18n/formatDate'
import { arrivalDay } from '../letters/dates'

export interface FlyingLetter {
  id: string
  direction: 'incoming' | 'outgoing' | 'self'
  /** Собеседник: отправитель у летящего ко мне, получатель у летящего от меня. */
  username: string | null
  senderCity: LetterResponse['sender_city']
  recipientCity: LetterResponse['recipient_city']
  /** День прилёта. Времени в пути не знает никто, даже отправитель. */
  arrives: string | null
}

export interface DeskLetters {
  arrived: IncomingLetter[]
  flying: FlyingLetter[]
  drafts: LetterResponse[]
}

/**
 * Раскладка двух списков сервера по зонам стола. Статус берётся из ответа, порядок — тоже.
 * Письмо самому себе приходит в обоих списках: остаётся один конверт, в форме отправителя.
 * Списки обновляются не одновременно, поэтому летит оно или прилетело, решают входящие: иначе
 * между двумя ответами письмо раздваивалось бы или пропадало.
 */
export function layOutDesk(inbox: IncomingLetterView[], sent: LetterResponse[]): DeskLetters {
  const received = new Map(inbox.map((letter) => [letter.id, letter]))
  const sentIds = new Set(sent.map((letter) => letter.id))

  const toMe = inbox
    .filter((letter) => letter.view === 'incoming_preview')
    .filter((letter) => !sentIds.has(letter.id))
    .map((letter): FlyingLetter => ({
      id: letter.id,
      direction: 'incoming',
      username: letter.sender_username,
      senderCity: letter.sender_city,
      recipientCity: letter.recipient_city,
      arrives: dayStart(letter.deliver_on),
    }))

  const fromMe = sent
    .filter((letter) => {
      const view = received.get(letter.id)?.view
      return view ? view === 'incoming_preview' : letter.status === 'in_transit'
    })
    .map((letter): FlyingLetter => {
      const toSelf = received.get(letter.id)
      return {
        id: letter.id,
        direction: toSelf ? 'self' : 'outgoing',
        username: letter.recipient_username,
        senderCity: letter.sender_city,
        recipientCity: letter.recipient_city,
        arrives: arrivalDay(letter),
      }
    })

  return {
    arrived: inbox.filter(
      (letter): letter is IncomingLetter =>
        letter.view === 'incoming' && letter.status === 'delivered',
    ),
    flying: [...toMe, ...fromMe],
    drafts: sent.filter((letter) => letter.status === 'draft' || letter.status === 'sealed'),
  }
}
