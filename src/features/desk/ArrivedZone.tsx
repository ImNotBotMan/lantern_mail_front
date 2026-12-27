import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import type { IncomingLetter } from '../../api'
import { formatNearDate } from '../../shared/i18n/formatDate'
import { WaxSeal } from '../../shared/ui'
import { cityName } from '../city'
import { firstLine } from '../letters/firstLine'
import { lettersPaths } from '../letters/paths'
import styles from './desk.module.css'
import { deskItem, deskKeys } from './deskItem'
import { PostageStamp } from './PostageStamp'
import { ZoneHeader } from './ZoneHeader'

interface ArrivedZoneProps {
  letters: IncomingLetter[]
  flyingCount: number
  now: number
}

/** Пришедшее и не прочитанное: верхнее письмо стопки одной строкой, под ним — край следующего. */
export function ArrivedZone({ letters, flyingCount, now }: ArrivedZoneProps) {
  const { t, i18n } = useTranslation('desk')
  const [top, under] = letters

  function route(letter: IncomingLetter): string {
    const delivered = t('arrived.delivered', {
      when: formatNearDate(letter.delivered_at, i18n.language, now, true),
    })
    if (!letter.sender_city || !letter.recipient_city) return delivered
    const path = t('letters:letter.path', {
      from: cityName(letter.sender_city, i18n.language),
      to: cityName(letter.recipient_city, i18n.language),
    })
    return `${delivered} · ${path}`
  }

  const sender = (letter: IncomingLetter) =>
    letter.sender_username ?? t('letters:letter.unknownSender')

  return (
    <section aria-labelledby="desk-arrived">
      <ZoneHeader
        id="desk-arrived"
        glyph="❦"
        title={t('arrived.title')}
        meta={t('arrived.unread', { count: letters.length })}
      />

      {top ? (
        <div className={styles.stack}>
          {under ? (
            <div
              className={`${styles.letterCard} ${styles.letterUnder}`}
              aria-hidden="true"
              {...deskItem(deskKeys.under(under.id))}
            >
              <div className={styles.letterRoute}>{route(under)}</div>
              <div className={styles.letterSender}>{sender(under)}</div>
              <p className={styles.letterPreview}>{firstLine(under.body)}</p>
            </div>
          ) : null}

          <Link
            to={lettersPaths.letter(top.id)}
            className={`${styles.letterCard} ${styles.letterTop}`}
            {...deskItem(deskKeys.top(top.id))}
          >
            <span className={styles.letterTopRow}>
              <span>
                <span className={styles.unreadBadge}>
                  <span className={styles.unreadDot} />
                  {t('arrived.badge')}
                </span>
                <span className={`${styles.letterRoute} ${styles.letterRouteTop}`}>
                  {route(top)}
                </span>
              </span>
              <PostageStamp key={top.id} stampId={top.wrapper.stamp_id} />
            </span>
            <span className={styles.letterSender}>{sender(top)}</span>
            <span className={styles.letterPreview}>{firstLine(top.body)}</span>
            <span className={styles.letterFooter}>
              <span className={styles.letterHint}>{t('arrived.open')}</span>
              <WaxSeal />
            </span>
          </Link>
        </div>
      ) : (
        <div className={styles.quiet} {...deskItem('quiet')}>
          <p className={styles.quietText}>
            {flyingCount > 0
              ? t('arrived.quietFlying', { count: flyingCount })
              : t('arrived.quiet')}
          </p>
          <span className={styles.quietGlyph} aria-hidden="true">
            ✧
          </span>
        </div>
      )}
    </section>
  )
}
