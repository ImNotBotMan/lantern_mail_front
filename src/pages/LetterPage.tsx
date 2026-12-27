import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { ApiError } from '../api/errors'
import {
  Envelope,
  isUnreadByMe,
  LetterActions,
  LetterView,
  lettersPaths,
  useLetter,
} from '../features/letters'
import { useReadLetter } from '../features/letters/useLetterActions'
import { useSession } from '../features/session'
import { errorMessage } from '../shared/i18n/apiError'
import { Button, LinkButton, Spinner } from '../shared/ui'
import styles from './LetterPage.module.css'

/**
 * Экран письма. Представление выбирается по полю `view` из ответа сервера: отправитель,
 * конверт в пути или доставленное письмо. Клиент не решает, что показать.
 */
export function LetterPage() {
  const { id } = useParams()
  const { t } = useTranslation('letters')
  const { data, isPending, isError, error, refetch } = useLetter(id ?? '')
  const { mutate: markRead } = useReadLetter()
  const { user } = useSession()
  // Прочтение — один раз на письмо: повторный заход в уже прочитанное запрос не шлёт.
  const readRequested = useRef<string | null>(null)

  useEffect(() => {
    if (!data || !isUnreadByMe(data, user?.username)) return
    if (readRequested.current === data.id) return
    readRequested.current = data.id
    markRead(data.id)
  }, [data, markRead, user?.username])

  if (isPending) return <Spinner />

  if (isError) {
    const missing = error instanceof ApiError && error.status === 404
    return (
      <section>
        <h1>{t('letter.title')}</h1>
        <p>{missing ? t('letter.missing') : errorMessage(error)}</p>
        {missing ? null : (
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('common:actions.retry')}
          </Button>
        )}
        <p>
          <LinkButton to={lettersPaths.inbox}>{t('inbox.title')}</LinkButton>{' '}
          <LinkButton to={lettersPaths.sent}>{t('sent.title')}</LinkButton>
        </p>
      </section>
    )
  }

  return (
    <section>
      <h1 className={styles.title}>{t('letter.title')}</h1>
      {data.view === 'incoming_preview' ? (
        <Envelope letter={data} />
      ) : (
        <LetterView letter={data} fullScreen />
      )}
      {data.view === 'sender' ? <LetterActions letter={data} /> : null}
    </section>
  )
}
