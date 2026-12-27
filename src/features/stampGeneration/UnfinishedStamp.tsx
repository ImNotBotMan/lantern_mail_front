import { useTranslation } from 'react-i18next'

import { LinkButton } from '../../shared/ui'
import { useSession } from '../session'
import { readLastGeneration } from './lastGeneration'
import { stampGenerationPaths } from './paths'
import styles from './stampGeneration.module.css'
import { useGeneration } from './useStampGeneration'

/** Напоминание о марке, от которой ушли: рисуется, ждёт решения или не вышла. */
export function UnfinishedStamp() {
  const { t } = useTranslation('stamps')
  const { user } = useSession()
  const id = user ? readLastGeneration(user.id) : null
  const { data } = useGeneration(id)

  // Черновик без картинки уже удалён сервером — звать к нему незачем.
  if (!data || data.status === 'published' || (data.status === 'done' && !data.image_url)) {
    return null
  }

  const text =
    data.status === 'pending'
      ? 'unfinished.pending'
      : data.status === 'done'
        ? 'unfinished.done'
        : 'unfinished.failed'

  return (
    <div className={styles.unfinished} role="status">
      <p>{t(text, { title: data.title })}</p>
      <LinkButton to={stampGenerationPaths.one(data.id)}>{t('unfinished.open')}</LinkButton>
    </div>
  )
}
