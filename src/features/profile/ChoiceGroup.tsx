import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import type { ProfileOption } from '../../api'
import { optionName } from './optionName'
import styles from './ProfileForm.module.css'

interface ChoiceGroupProps {
  legend: string
  hint: string
  error?: string
  max: number
  groups: { code: string; title?: string; options: ProfileOption[] }[]
  /** Коды в порядке выбора. */
  value: string[]
  onChange: (codes: string[]) => void
}

/** Выбор нескольких вариантов каталога. На верхней границе невыбранные выключены. */
export function ChoiceGroup({
  legend,
  hint,
  error,
  max,
  groups,
  value,
  onChange,
}: ChoiceGroupProps) {
  const { t, i18n } = useTranslation('profile')
  const id = useId()
  const full = value.length >= max

  function toggle(code: string) {
    onChange(value.includes(code) ? value.filter((item) => item !== code) : [...value, code])
  }

  return (
    <fieldset
      className={styles.group}
      aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
    >
      <legend className={styles.legend}>{legend}</legend>
      <p className={styles.hint}>
        <span id={`${id}-hint`}>{hint}</span>
        <span aria-live="polite">{t('chosen', { count: value.length, max })}</span>
      </p>

      {groups.map((group) => (
        <div key={group.code} className={styles.section}>
          {group.title ? <h3 className={styles.sectionTitle}>{group.title}</h3> : null}
          <div className={styles.chips}>
            {group.options.map((option) => {
              const checked = value.includes(option.code)
              return (
                <label key={option.code} className={styles.chip}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={full && !checked}
                    onChange={() => toggle(option.code)}
                  />
                  <span>{optionName(option, i18n.language)}</span>
                </label>
              )
            })}
          </div>
        </div>
      ))}

      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
