import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { errorMessage } from '../../shared/i18n/apiError'
import { ErrorState, Spinner, usePhone } from '../../shared/ui'
import { lettersPaths } from '../letters/paths'
import { useInboxLetters, useSentLetters } from '../letters/useLetters'
import { ArrivedZone } from './ArrivedZone'
import styles from './desk.module.css'
import { layOutDesk } from './deskLetters'
import { DraftsZone } from './DraftsZone'
import { EmptyDesk } from './EmptyDesk'
import { FlyingZone } from './FlyingZone'
import { useNow } from './useNow'

function Divider() {
  return (
    <svg className={styles.divider} viewBox="0 0 600 18" fill="none" aria-hidden="true">
      <g stroke="currentColor">
        <line x1="0" y1="9" x2="268" y2="9" strokeWidth="0.9" strokeOpacity="0.55" />
        <path d="M268 9 C276 3, 286 3, 294 9 C286 15, 276 15, 268 9 Z" />
        <polygon points="300,3 306,9 300,15 294,9" />
        <path d="M332 9 C324 3, 314 3, 306 9 C314 15, 324 15, 332 9 Z" />
        <line x1="332" y1="9" x2="600" y2="9" strokeWidth="0.9" strokeOpacity="0.55" />
      </g>
    </svg>
  )
}

/**
 * Главный экран: что пришло, что летит и что осталось дописать (docs/specs/module-desk.md).
 * Данные — те же два списка, что у «Входящих» и «Отправленных»; своих запросов у стола нет.
 */
export function Desk() {
  const { t } = useTranslation('desk')
  const inbox = useInboxLetters()
  const sent = useSentLetters()
  const now = useNow()
  const phone = usePhone()

  const letters = useMemo(
    () => (inbox.data && sent.data ? layOutDesk(inbox.data, sent.data) : null),
    [inbox.data, sent.data],
  )
  function content() {
    // Половина стола врала бы, что писем нет, поэтому ждём и показываем оба списка вместе.
    if (!letters) {
      const failed = [inbox, sent].filter((query) => query.isError)
      if (failed.length === 0) return <Spinner />
      return (
        <ErrorState
          message={errorMessage(failed[0]?.error)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      )
    }

    if (inbox.data?.length === 0 && sent.data?.length === 0) return <EmptyDesk />

    // На телефоне одна колонка, и летящее важнее черновиков: порядок в разметке — порядок чтения.
    if (phone) {
      return (
        <div className={styles.grid}>
          <ArrivedZone letters={letters.arrived} flyingCount={letters.flying.length} now={now} />
          <FlyingZone letters={letters.flying} now={now} />
          {letters.drafts.length > 0 ? <DraftsZone letters={letters.drafts} now={now} /> : null}
        </div>
      )
    }

    return (
      <div className={styles.grid}>
        <div className={styles.left}>
          <ArrivedZone letters={letters.arrived} flyingCount={letters.flying.length} now={now} />
          <Divider />
          <DraftsZone letters={letters.drafts} now={now} />
        </div>
        <FlyingZone letters={letters.flying} now={now} />
      </div>
    )
  }

  return (
    <div className={styles.desk}>
      <h1 className={styles.visuallyHidden}>{t('title')}</h1>
      <div className={styles.content}>{content()}</div>
      <footer className={styles.footer}>
        <p className={styles.footerMotto}>{t('motto')}</p>
        <span className={styles.footerLinks}>
          <Link to={lettersPaths.inbox} className={styles.deskLink}>
            {t('allInbox')}
          </Link>
          <Link to={lettersPaths.sent} className={styles.deskLink}>
            {t('allSent')}
          </Link>
        </span>
      </footer>
    </div>
  )
}
