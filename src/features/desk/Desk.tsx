import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'

import { errorMessage } from '../../shared/i18n/apiError'
import { ErrorState, Spinner } from '../../shared/ui'
import { lettersPaths } from '../letters/paths'
import { useInboxLetters, useSentLetters } from '../letters/useLetters'
import { ArrivedZone } from './ArrivedZone'
import styles from './desk.module.css'
import { DESK_FILTERS, flyingFor, layOutDesk } from './deskLetters'
import type { DeskFilter, DeskLetters } from './deskLetters'
import { DraftsZone } from './DraftsZone'
import { EmptyDesk } from './EmptyDesk'
import { FlyingZone } from './FlyingZone'
import { useNow } from './useNow'

const FILTER_PARAM = 'show'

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

function Filters({
  letters,
  value,
  onChange,
}: {
  letters: DeskLetters
  value: DeskFilter
  onChange: (filter: DeskFilter) => void
}) {
  const { t } = useTranslation('desk')
  const counts: Record<DeskFilter, number> = {
    all: letters.arrived.length + letters.flying.length,
    incoming: flyingFor('incoming', letters.flying).length,
    outgoing: flyingFor('outgoing', letters.flying).length,
    delivered: letters.arrived.length,
  }

  return (
    <div className={styles.filters} role="group" aria-label={t('filter.label')}>
      {DESK_FILTERS.map((filter) => (
        <button
          key={filter}
          type="button"
          className={filter === value ? `${styles.pill} ${styles.pillActive}` : styles.pill}
          aria-pressed={filter === value}
          onClick={() => onChange(filter)}
        >
          {t(`filter.${filter}`)} <span className={styles.pillCount}>{counts[filter]}</span>
        </button>
      ))}
    </div>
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
  const [params, setParams] = useSearchParams()

  const letters = useMemo(
    () => (inbox.data && sent.data ? layOutDesk(inbox.data, sent.data) : null),
    [inbox.data, sent.data],
  )
  const filter = DESK_FILTERS.find((item) => item === params.get(FILTER_PARAM)) ?? 'all'

  function show(next: DeskFilter) {
    setParams(next === 'all' ? {} : { [FILTER_PARAM]: next }, { replace: true })
  }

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

    const showArrived = filter === 'all' || filter === 'delivered'
    const showFlying = filter !== 'delivered'

    return (
      <>
        <Filters letters={letters} value={filter} onChange={show} />
        <div className={styles.grid}>
          <div className={styles.left}>
            {showArrived ? (
              <>
                <ArrivedZone
                  letters={letters.arrived}
                  flyingCount={letters.flying.length}
                  now={now}
                />
                <Divider />
              </>
            ) : null}
            <DraftsZone letters={letters.drafts} now={now} />
          </div>
          {showFlying ? <FlyingZone letters={flyingFor(filter, letters.flying)} now={now} /> : null}
        </div>
      </>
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
