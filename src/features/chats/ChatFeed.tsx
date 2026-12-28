import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '../../api'
import type { AnyLetter } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LinkButton,
  MoreMenu,
  Spinner,
  usePhone,
} from '../../shared/ui'
import { BlockConfirm, useBlockedUsers } from '../blocks'
import { Envelope, LetterView } from '../letters'
import { useSession } from '../session'
import { ChatComposer } from './ChatComposer'
import { chatTitle } from './chatTitle'
import styles from './chats.module.css'
import { chatsPaths } from './paths'
import { SealedLetters } from './SealedLetters'
import { UnreadLetter } from './UnreadLetter'
import { useConversationFeed } from './useChats'

/**
 * Летящее ко мне — конверт с днём прилёта, пришедшее — первая строка до открытия, остальное —
 * целиком. В чате «Себе» сервер отдаёт письма в форме получателя, и правила те же.
 */
function FeedLetter({ letter }: { letter: AnyLetter }) {
  return (
    <li className={letter.view === 'sender' ? styles.mine : styles.theirs}>
      {letter.view === 'incoming_preview' ? (
        <Envelope letter={letter} />
      ) : letter.view === 'incoming' && letter.status === 'delivered' ? (
        <UnreadLetter letter={letter} />
      ) : (
        <LetterView letter={letter} />
      )}
    </li>
  )
}

/**
 * Диалог: лента писем с подгрузкой более ранних и композер под ней. Можно ли писать, решает
 * сервер полем `can_write`; клиент лишь прячет композер у замороженного чата.
 */
export function ChatFeed({ id }: { id: string }) {
  const { t } = useTranslation(['chats', 'blocks'])
  const { user } = useSession()
  const phone = usePhone()
  const blocked = useBlockedUsers()
  const [blocking, setBlocking] = useState(false)
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isRefetchError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useConversationFeed(id)

  const letters = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data])

  const conversation = data?.pages[0]?.conversation

  if (isPending) return <Spinner />

  if (isError && !conversation) {
    const missing = error instanceof ApiError && error.status === 404
    return (
      <section>
        {missing ? (
          <EmptyState message={t('chat.missing')} />
        ) : (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        )}
        <LinkButton to={chatsPaths.list}>{t('chat.back')}</LinkButton>
      </section>
    )
  }

  if (!conversation) return null

  const recipient = conversation.is_self ? user?.username : conversation.peer_username
  const peer = conversation.is_self ? null : conversation.peer_username
  // Уже заблокированного снова не предлагаем; снимают блокировку в настройках.
  const canBlock = peer !== null && !blocked.data?.some(({ username }) => username === peer)
  // Сервер отдаёт новые вперёд; в ленте читаем сверху вниз, чтобы последнее было у композера.
  const chronological = [...letters].reverse()

  return (
    <section>
      <header className={styles.chatHeader}>
        <h1>{chatTitle(conversation, t)}</h1>
        {conversation.can_write ? null : <Badge tone="muted">{t('list.frozen')}</Badge>}
        {/* На телефоне назад ведёт строка над перепиской. */}
        {phone ? null : <LinkButton to={chatsPaths.list}>{t('chat.back')}</LinkButton>}
        {canBlock ? (
          <span className={styles.chatMenu}>
            <MoreMenu
              subject={peer}
              items={[{ label: t('blocks:block'), onSelect: () => setBlocking(true) }]}
            />
          </span>
        ) : null}
      </header>

      {canBlock && blocking ? (
        <div className={styles.blocking}>
          <BlockConfirm username={peer} onClose={() => setBlocking(false)} />
        </div>
      ) : null}

      {isRefetchError ? (
        <p className={styles.alert} role="alert">
          {t('chat.refreshFailed', { reason: errorMessage(error) })}
        </p>
      ) : null}

      {hasNextPage ? (
        <div className={styles.earlier}>
          {isFetchNextPageError ? (
            <p className={styles.alert} role="alert">
              {errorMessage(error)}
            </p>
          ) : null}
          <Button
            variant="secondary"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {isFetchingNextPage ? t('common:state.loading') : t('chat.earlier')}
          </Button>
        </div>
      ) : null}

      {chronological.length === 0 ? (
        <EmptyState message={t('chat.empty')} />
      ) : (
        <ol className={styles.feed}>
          {chronological.map((letter) => (
            <FeedLetter key={letter.id} letter={letter} />
          ))}
        </ol>
      )}

      {conversation.can_write && recipient ? (
        <>
          <SealedLetters recipient={recipient} />
          <ChatComposer recipient={recipient} />
        </>
      ) : null}
      {conversation.can_write ? null : <p className={styles.frozen}>{t('chat.frozen')}</p>}
    </section>
  )
}
