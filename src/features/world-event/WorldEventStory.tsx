import { useTranslation } from 'react-i18next'

import type { LetterWorldEvent } from '../../api'
import styles from './worldEvent.module.css'
import { WorldEventIcon } from './WorldEventIcon'

/** Что случилось с письмом в пути: след события, при котором его отправили. */
export function WorldEventStory({ event }: { event: LetterWorldEvent }) {
  const { i18n } = useTranslation()

  return (
    <p className={styles.story}>
      <WorldEventIcon code={event.code} />
      {i18n.language === 'en' ? event.story_en : event.story_ru}
    </p>
  )
}
