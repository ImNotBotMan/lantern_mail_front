import { useTranslation } from 'react-i18next'

import { errorMessage } from '../../shared/i18n/apiError'
import { Button } from '../../shared/ui'
import styles from './blocks.module.css'
import { useBlock } from './useBlocks'

interface BlockConfirmProps {
  username: string
  /** Вопрос закрыт: человека заблокировали или передумали. */
  onClose: () => void
}

/** Вопрос перед блокировкой: один и тот же в друзьях, заявках, поиске и переписке. */
export function BlockConfirm({ username, onClose }: BlockConfirmProps) {
  const { t } = useTranslation('blocks')
  const block = useBlock()

  return (
    <div className={styles.confirm}>
      <p className={styles.question}>{t('confirm.question', { username })}</p>
      <p className={styles.consequence}>{t('confirm.consequence')}</p>
      {block.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(block.error)}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button
          variant="danger"
          disabled={block.isPending}
          onClick={() => block.mutate(username, { onSuccess: onClose })}
        >
          {t('block')}
        </Button>
        <Button variant="secondary" disabled={block.isPending} onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
      </div>
    </div>
  )
}
