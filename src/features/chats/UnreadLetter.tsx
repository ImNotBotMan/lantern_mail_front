import { useTranslation } from 'react-i18next'

import type { IncomingLetter } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import { Button } from '../../shared/ui'
import { LetterView } from '../letters'
import { CityPath } from '../letters/CityPath'
import { inboxDateLine } from '../letters/dates'
import { firstLine } from '../letters/firstLine'
import letterStyles from '../letters/letters.module.css'
import { StatusBadge } from '../letters/StatusBadge'
import styles from './chats.module.css'
import { useOpenLetter } from './useChatActions'

/**
 * Доставленное, но не открытое письмо в ленте: первая строка и «Развернуть лист». Открытие —
 * это прочтение, поэтому текст показываем из ответа `POST /read`, а не раньше него.
 */
export function UnreadLetter({ letter }: { letter: IncomingLetter }) {
  const { t, i18n } = useTranslation('letters')
  const open = useOpenLetter()

  if (open.data) return <LetterView letter={open.data} />

  return (
    <article className={letterStyles.envelope}>
      <span className={letterStyles.party}>
        {t('letter.from', { username: letter.sender_username ?? t('letter.unknownSender') })}
      </span>
      <StatusBadge status={letter.status} />
      <CityPath senderCity={letter.sender_city} recipientCity={letter.recipient_city} />
      <p className={letterStyles.note}>{inboxDateLine(letter, t, i18n.language)}</p>
      <p className={styles.unreadLine}>{firstLine(letter.body)}</p>
      {open.isError ? (
        <p className={styles.alert} role="alert">
          {errorMessage(open.error)}
        </p>
      ) : null}
      <Button disabled={open.isPending} onClick={() => open.mutate(letter.id)}>
        {t('letter.open')}
      </Button>
    </article>
  )
}
