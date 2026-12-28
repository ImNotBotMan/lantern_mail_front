import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'

import { ApiError } from '../../api/errors'
import type { UserSearchResult } from '../../api/types'
import { errorMessage } from '../../shared/i18n/apiError'
import { Badge, Button, EmptyState, ErrorState, Field, MoreMenu, Spinner } from '../../shared/ui'
import { BlockConfirm } from '../blocks'
import styles from './FriendsList.module.css'
import {
  useAcceptFriendRequest,
  useDeclineFriendRequest,
  useSendFriendRequest,
  useWithdrawFriendRequest,
} from './useFriendRequests'
import { useUnfriend } from './useUnfriend'
import { useUserSearch } from './useUserSearch'

/**
 * Коды, после которых строка не показывает ошибку: мутация сбрасывает списки, и строка
 * перерисовывается по свежему `relationship` (docs/specs/module-friends.md).
 */
function isStaleRelationshipError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'friend_request_exists' ||
      error.code === 'already_friends' ||
      error.code === 'friend_request_not_pending')
  )
}

function SearchResultRow({ result }: { result: UserSearchResult }) {
  const { t } = useTranslation(['friends', 'blocks'])
  const send = useSendFriendRequest()
  const withdraw = useWithdrawFriendRequest()
  const accept = useAcceptFriendRequest()
  const decline = useDeclineFriendRequest()
  const unfriend = useUnfriend()

  const [confirming, setConfirming] = useState<'unfriend' | 'block' | null>(null)
  const [rowError, setRowError] = useState<unknown>(null)

  const mutating =
    send.isPending ||
    withdraw.isPending ||
    accept.isPending ||
    decline.isPending ||
    unfriend.isPending

  async function act(action: () => Promise<unknown>) {
    setRowError(null)
    try {
      await action()
    } catch (cause) {
      if (!isStaleRelationshipError(cause)) setRowError(cause)
    }
  }

  function actions(): React.ReactNode {
    switch (result.relationship) {
      case 'none':
        return (
          <Button
            onClick={() => void act(() => send.mutateAsync(result.username))}
            disabled={mutating}
          >
            {t('search.add')}
          </Button>
        )
      case 'outgoing_request':
        return (
          <>
            <Badge>{t('search.requested')}</Badge>
            <Button
              variant="secondary"
              disabled={mutating}
              onClick={() => void act(() => withdraw.mutateAsync(result.request_id ?? ''))}
            >
              {t('search.withdraw')}
            </Button>
          </>
        )
      case 'incoming_request':
        return (
          <>
            <Button
              disabled={mutating}
              onClick={() => void act(() => accept.mutateAsync(result.request_id ?? ''))}
            >
              {t('search.accept')}
            </Button>
            <Button
              variant="secondary"
              disabled={mutating}
              onClick={() => void act(() => decline.mutateAsync(result.request_id ?? ''))}
            >
              {t('search.decline')}
            </Button>
          </>
        )
      case 'friend':
        return null
    }
  }

  const menu = [
    ...(result.relationship === 'friend'
      ? [{ label: t('search.unfriend'), onSelect: () => setConfirming('unfriend') }]
      : []),
    { label: t('blocks:block'), onSelect: () => setConfirming('block') },
  ]

  return (
    <li className={`${styles.row} ${styles.withMenu}`}>
      <div className={styles.rowMain}>
        <span className={styles.username}>{result.username}</span>
        {rowError ? (
          <p className={styles.error} role="alert">
            {errorMessage(rowError)}
          </p>
        ) : null}
      </div>
      {confirming === 'block' ? (
        <BlockConfirm username={result.username} onClose={() => setConfirming(null)} />
      ) : confirming === 'unfriend' && result.relationship === 'friend' ? (
        <div className={styles.confirm}>
          <p className={styles.confirmText}>
            {t('list.unfriendConfirm', { username: result.username })}
          </p>
          <div className={styles.confirmActions}>
            <Button
              variant="danger"
              disabled={mutating}
              onClick={() => void act(() => unfriend.mutateAsync(result.username))}
            >
              {t('list.unfriendConfirmYes')}
            </Button>
            <Button variant="secondary" disabled={mutating} onClick={() => setConfirming(null)}>
              {t('common:actions.cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.confirmActions}>
          {actions()}
          <span className={styles.rowMenu}>
            <MoreMenu subject={result.username} disabled={mutating} items={menu} />
          </span>
        </div>
      )}
    </li>
  )
}

export function UserSearch() {
  const { t } = useTranslation('friends')
  // Поиск на пустом столе открывает эту вкладку с уже введённым именем (module-desk.md).
  const { state: from } = useLocation() as { state: { search?: string } | null }
  const [input, setInput] = useState(from?.search ?? '')
  const { state, query } = useUserSearch(input)

  const hint =
    state === 'tooShort' ? t('search.hint') : state === 'invalid' ? t('search.invalid') : undefined

  return (
    <section className={styles.section}>
      <header className={styles.header}>
        <h2>{t('search.title')}</h2>
      </header>

      <Field
        label={t('search.label')}
        hint={hint}
        value={input}
        onChange={(event) => setInput(event.target.value)}
        type="text"
        autoComplete="off"
      />

      {query.isFetching && !query.isPlaceholderData ? <Spinner /> : null}

      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}

      {state === 'ready' && query.data && query.data.length === 0 ? (
        <EmptyState message={t('search.empty')} />
      ) : null}

      {query.data && query.data.length > 0 ? (
        <ul className={styles.list}>
          {query.data.map((result) => (
            <SearchResultRow key={result.username} result={result} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}
