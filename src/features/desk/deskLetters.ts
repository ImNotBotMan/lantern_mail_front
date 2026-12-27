import type { IncomingLetter, IncomingLetterView, LetterResponse } from '../../api'

export const DESK_FILTERS = ['all', 'incoming', 'outgoing', 'delivered'] as const

export type DeskFilter = (typeof DESK_FILTERS)[number]

export interface FlyingLetter {
  id: string
  direction: 'incoming' | 'outgoing' | 'self'
  /** Собеседник: отправитель у летящего ко мне, получатель у летящего от меня. */
  username: string | null
  senderCity: LetterResponse['sender_city']
  recipientCity: LetterResponse['recipient_city']
  /** Есть только у своих писем: получателю сервер время прилёта не говорит. */
  deliverAt: string | null
}

export interface DeskLetters {
  arrived: IncomingLetter[]
  flying: FlyingLetter[]
  drafts: LetterResponse[]
}

/**
 * Раскладка двух списков сервера по зонам стола. Статус берётся из ответа, порядок — тоже.
 * Письмо самому себе приходит в обоих списках: остаётся один конверт, в форме отправителя.
 */
export function layOutDesk(inbox: IncomingLetterView[], sent: LetterResponse[]): DeskLetters {
  const inboxIds = new Set(inbox.map((letter) => letter.id))
  const sentIds = new Set(sent.map((letter) => letter.id))

  const toMe = inbox
    .filter((letter) => letter.view === 'incoming_preview' && !sentIds.has(letter.id))
    .map((letter): FlyingLetter => ({
      id: letter.id,
      direction: 'incoming',
      username: letter.sender_username,
      senderCity: letter.sender_city,
      recipientCity: letter.recipient_city,
      deliverAt: null,
    }))

  const fromMe = sent
    .filter((letter) => letter.status === 'in_transit')
    .map((letter): FlyingLetter => ({
      id: letter.id,
      direction: inboxIds.has(letter.id) ? 'self' : 'outgoing',
      username: letter.recipient_username,
      senderCity: letter.sender_city,
      recipientCity: letter.recipient_city,
      deliverAt: letter.deliver_at,
    }))

  return {
    arrived: inbox.filter(
      (letter): letter is IncomingLetter =>
        letter.view === 'incoming' && letter.status === 'delivered',
    ),
    flying: [...toMe, ...fromMe],
    drafts: sent.filter((letter) => letter.status === 'draft' || letter.status === 'sealed'),
  }
}

/** Письмо себе летит и от меня, и ко мне — оно видно в обоих фильтрах. */
export function flyingFor(filter: DeskFilter, flying: FlyingLetter[]): FlyingLetter[] {
  if (filter === 'incoming' || filter === 'outgoing') {
    return flying.filter((letter) => letter.direction === filter || letter.direction === 'self')
  }
  return filter === 'delivered' ? [] : flying
}
