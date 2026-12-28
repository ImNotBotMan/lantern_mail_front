import { useTranslation } from 'react-i18next'

import { ApiError } from '../../api'
import type { BlockedUser } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import { formatDate } from '../../shared/i18n/formatDate'
import { Button, ErrorState } from '../../shared/ui'
import styles from './blocks.module.css'
import { useBlockedUsers, useUnblock } from './useBlocks'

function BlockedRow({ blocked }: { blocked: BlockedUser }) {
  const { t, i18n } = useTranslation('blocks')
  const unblock = useUnblock()
  // «Блокировки уже нет» — не ошибка: список перечитан, строка исчезнет.
  const failed =
    unblock.isError && !(unblock.error instanceof ApiError && unblock.error.code === 'not_found')

  return (
    <li className={styles.row}>
      <div className={styles.person}>
        <span className={styles.username}>{blocked.username}</span>
        <span className={styles.since}>
          {t('list.since', { date: formatDate(blocked.blocked_at, i18n.language) })}
        </span>
        {failed ? (
          <p className={styles.error} role="alert">
            {errorMessage(unblock.error)}
          </p>
        ) : null}
      </div>
      <Button
        variant="secondary"
        aria-label={t('list.unblockOne', { username: blocked.username })}
        disabled={unblock.isPending}
        onClick={() => unblock.mutate(blocked.username)}
      >
        {t('list.unblock')}
      </Button>
    </li>
  )
}

/** Раздел настроек «Заблокированные». Пока блокировать некого, раздела нет. */
export function BlockedUsers() {
  const { t } = useTranslation('blocks')
  const { data, isError, error, refetch } = useBlockedUsers()

  if (!isError && !data?.length) return null

  return (
    <section className={styles.section}>
      <h3 className={styles.title}>{t('list.title')}</h3>
      {isError ? <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} /> : null}
      {data?.length ? (
        <>
          <ul className={styles.list}>
            {data.map((blocked) => (
              <BlockedRow key={blocked.username} blocked={blocked} />
            ))}
          </ul>
          <p className={styles.note}>{t('list.note')}</p>
        </>
      ) : null}
    </section>
  )
}
