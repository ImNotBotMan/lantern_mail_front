import { useTranslation } from 'react-i18next'

import { useWorldEvent } from './useWorldEvent'
import styles from './worldEvent.module.css'
import { WorldEventIcon } from './WorldEventIcon'

/**
 * Что происходит в мире прямо сейчас. В спокойное время и при ошибке не показывается: событие —
 * украшение стола, и письмам оно мешать не должно (docs/specs/module-world-event.md).
 */
export function WorldEventBanner() {
  const { t, i18n } = useTranslation('desk')
  const { data: event } = useWorldEvent()

  if (!event) return null

  const english = i18n.language === 'en'

  return (
    // Ключ — код: сменившееся событие появляется заново, а не подменяет текст на месте.
    <section key={event.code} className={styles.reveal} aria-label={t('worldEvent')}>
      <div className={styles.clip}>
        <div className={styles.banner}>
          <span className={styles.medallion}>
            <WorldEventIcon code={event.code} />
          </span>
          <div className={styles.text}>
            <p className={styles.label} aria-hidden="true">
              {t('worldEvent')}
            </p>
            <p className={styles.name}>{english ? event.name_en : event.name_ru}</p>
            <p className={styles.description}>
              {english ? event.description_en : event.description_ru}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
