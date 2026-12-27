import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'

import { ApiError } from '../../api'
import type { StampGenerationCreate } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import { formatNearDate } from '../../shared/i18n/formatDate'
import { Button, Field, Textarea } from '../../shared/ui'
import { useSession } from '../session'
import { BlankStamp } from './BlankStamp'
import { rememberGeneration } from './lastGeneration'
import { stampGenerationPaths } from './paths'
import styles from './stampGeneration.module.css'
import { useGenerationQuota, useStartGeneration } from './useStampGeneration'

// Пределы те же, что у сервера: он обрезает пробелы по краям и считает длину после.
const TITLE_MAX = 64
const SUBJECT_MIN = 3
const SUBJECT_MAX = 300

const EXAMPLES = ['owl', 'whale', 'tram'] as const

/** Заявка на марку: название и сюжет. Стиль серии задаёт сервер, поэтому выбирать его негде. */
export function GenerationForm() {
  const { t, i18n } = useTranslation('stamps')
  const { user } = useSession()
  const navigate = useNavigate()
  const { state } = useLocation()
  // «Нарисовать другую» возвращает сюда с прежним текстом: чаще правят слово, а не всё.
  const initial = state as Partial<StampGenerationCreate> | null
  const [title, setTitle] = useState(initial?.title ?? '')
  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [submitted, setSubmitted] = useState(false)
  // Время для подписи «новая — завтра» берём один раз: на ходу оно не нужно.
  const [now] = useState(() => Date.now())
  const quota = useGenerationQuota()
  const start = useStartGeneration()

  const data = { title: title.trim(), subject: subject.trim() }
  const titleError = submitted && data.title === '' ? t('form.titleRequired') : undefined
  const subjectError =
    submitted && data.subject.length < SUBJECT_MIN ? t('form.subjectRequired') : undefined
  const exhausted = quota.data?.remaining === 0

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (data.title === '' || data.subject.length < SUBJECT_MIN) return
    start.mutate(data, {
      onSuccess: ({ id }) => {
        if (user) rememberGeneration(user.id, id)
        // Форма уходит из истории: «Назад» с готовой марки ведёт к маркам, а не к заявке.
        void navigate(stampGenerationPaths.one(id), { replace: true })
      },
    })
  }

  return (
    <div className={styles.workshop}>
      <div className={`${styles.canvas} ${styles.decorative}`}>
        <BlankStamp />
      </div>

      <form className={styles.form} noValidate onSubmit={submit}>
        <p className={styles.lead}>{t('form.lead')}</p>

        <Field
          label={t('form.title')}
          value={title}
          maxLength={TITLE_MAX}
          autoComplete="off"
          error={titleError}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Textarea
          label={t('form.subject')}
          className={styles.subject}
          value={subject}
          maxLength={SUBJECT_MAX}
          placeholder={t('form.subjectPlaceholder')}
          hint={t('form.subjectHint')}
          error={subjectError}
          onChange={(event) => setSubject(event.target.value)}
        />

        <div className={styles.examples} role="group" aria-label={t('form.examples')}>
          <span className={styles.examplesLabel}>{t('form.examples')}</span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              className={styles.example}
              onClick={() => {
                setTitle(t(`examples.${example}.title`))
                setSubject(t(`examples.${example}.subject`))
              }}
            >
              {t(`examples.${example}.title`)}
            </button>
          ))}
        </div>

        {start.error ? (
          <p className={styles.alert} role="alert">
            {start.error instanceof ApiError && start.error.code === 'validation_error'
              ? t('form.invalid')
              : errorMessage(start.error)}
          </p>
        ) : null}

        <div className={styles.actions}>
          <Button type="submit" disabled={start.isPending || exhausted}>
            {start.isPending ? t('form.sending') : t('form.submit')}
          </Button>
          {quota.data ? (
            <p className={styles.quota}>
              {exhausted
                ? quota.data.next_available_at
                  ? t('quota.next', {
                      when: formatNearDate(quota.data.next_available_at, i18n.language, now, true),
                    })
                  : t('quota.none')
                : t('quota.left', { count: quota.data.remaining, limit: quota.data.limit })}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  )
}
