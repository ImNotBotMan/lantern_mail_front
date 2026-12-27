import { useTranslation } from 'react-i18next'

import type { IncomingLetterPreview } from '../../api'
import { WaxSeal } from '../../shared/ui'
import { CityPath } from './CityPath'
import { inboxDateLine } from './dates'
import styles from './letters.module.css'
import { StatusBadge } from './StatusBadge'

/**
 * Письмо в пути глазами получателя: отправитель, обёртка и день прилёта. Ни текста, ни
 * времени в ответе сервера нет — и экран их не придумывает (docs/specs/module-front-letters.md).
 */
export function Envelope({ letter }: { letter: IncomingLetterPreview }) {
  const { t, i18n } = useTranslation('letters')

  return (
    <article className={styles.envelope}>
      <WaxSeal />
      <span className={styles.party}>
        {t('letter.from', { username: letter.sender_username ?? t('letter.unknownSender') })}
      </span>
      <StatusBadge status={letter.status} />
      <CityPath senderCity={letter.sender_city} recipientCity={letter.recipient_city} />
      <p className={styles.note}>{inboxDateLine(letter, t, i18n.language)}</p>
      <p className={styles.note}>{t('letter.inTransitHint')}</p>
    </article>
  )
}
