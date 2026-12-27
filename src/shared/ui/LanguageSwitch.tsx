import { useTranslation } from 'react-i18next'

import { SUPPORTED_LANGUAGES, persistLanguage } from '../i18n'
import type { Language } from '../i18n'
import styles from './LanguageSwitch.module.css'

/**
 * Доступен до входа и в шапке приложения, а на телефоне — в настройках профиля
 * (docs/specs/module-i18n-ui.md). `onPaper` — цвета бумаги вместо цветов стола.
 */
export function LanguageSwitch({ onPaper = false }: { onPaper?: boolean }) {
  const { t, i18n } = useTranslation()

  function change(language: Language) {
    void i18n.changeLanguage(language)
    persistLanguage(language)
  }

  return (
    <select
      className={onPaper ? `${styles.select} ${styles.onPaper}` : styles.select}
      aria-label={t('language.label')}
      value={i18n.language}
      onChange={(event) => change(event.target.value as Language)}
    >
      {SUPPORTED_LANGUAGES.map((language) => (
        <option key={language} value={language}>
          {t(`language.${language}`)}
        </option>
      ))}
    </select>
  )
}
