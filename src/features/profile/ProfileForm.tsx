import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '../../api'
import type { OwnProfile, ProfileOptions, ProfileUpdate } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import { Button, Field, Textarea } from '../../shared/ui'
import { ChoiceGroup } from './ChoiceGroup'
import { optionName } from './optionName'
import styles from './ProfileForm.module.css'
import { useSaveProfile } from './useProfile'

const ABOUT_MAX = 300
const LANGUAGES_MAX = 5
const INTERESTS_MAX = 10

/** Коды ошибок, у которых в форме есть своё место; остальные видны над кнопками. */
const FIELD_ERRORS = [
  'about_too_long',
  'invalid_birth_date',
  'invalid_languages',
  'invalid_interests',
]

const sameList = (a: string[], b: string[]) => a.join() === b.join()

/** Сегодня по часам устройства, `YYYY-MM-DD`: позже родиться нельзя. */
function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

interface ProfileFormProps {
  profile: OwnProfile
  options: ProfileOptions
  onDone: () => void
}

export function ProfileForm({ profile, options, onDone }: ProfileFormProps) {
  const { t, i18n } = useTranslation(['profile', 'common'])
  const save = useSaveProfile()

  // Сравниваем с анкетой на момент открытия: фоновый перезапрос не меняет то, что правят
  const [initial] = useState(profile)
  const [about, setAbout] = useState(profile.about ?? '')
  const [birthDate, setBirthDate] = useState(profile.birth_date ?? '')
  const [languages, setLanguages] = useState(profile.languages)
  const [interests, setInterests] = useState(profile.interests)
  const [visible, setVisible] = useState(profile.visible_to_friends)

  function changes(): ProfileUpdate {
    const update: ProfileUpdate = {}
    const newAbout = about.trim() || null
    const newBirthDate = birthDate || null
    if (newAbout !== initial.about) update.about = newAbout
    if (newBirthDate !== initial.birth_date) update.birth_date = newBirthDate
    if (!sameList(languages, initial.languages)) update.languages = languages
    if (!sameList(interests, initial.interests)) update.interests = interests
    if (visible !== initial.visible_to_friends) update.visible_to_friends = visible
    return update
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const update = changes()
    if (Object.keys(update).length === 0) onDone()
    else save.mutate(update, { onSuccess: onDone })
  }

  const errorCode = save.error instanceof ApiError ? save.error.code : null
  const errorAt = (code: string) => (errorCode === code ? errorMessage(save.error) : undefined)
  const commonError = save.error && !FIELD_ERRORS.includes(errorCode ?? '')

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <Textarea
        label={t('about')}
        hint={t('aboutHint')}
        error={errorAt('about_too_long')}
        className={styles.about}
        maxLength={ABOUT_MAX}
        value={about}
        onChange={(event) => setAbout(event.target.value)}
      />

      <div className={styles.date}>
        <Field
          type="date"
          label={t('birthDate')}
          hint={t('birthDateHint')}
          error={errorAt('invalid_birth_date')}
          autoComplete="bday"
          max={today()}
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
        />
      </div>

      <ChoiceGroup
        legend={t('languages')}
        hint={t('languagesHint')}
        error={errorAt('invalid_languages')}
        max={LANGUAGES_MAX}
        groups={[{ code: 'languages', options: options.languages }]}
        value={languages}
        onChange={setLanguages}
      />

      <ChoiceGroup
        legend={t('interests')}
        hint={t('interestsHint')}
        error={errorAt('invalid_interests')}
        max={INTERESTS_MAX}
        groups={options.interest_groups.map((group) => ({
          code: group.code,
          title: optionName(group, i18n.language),
          options: group.interests,
        }))}
        value={interests}
        onChange={setInterests}
      />

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('visibility')}</legend>
        <p className={styles.hint}>{t('visibilityHint')}</p>
        <div className={styles.chips}>
          {[false, true].map((forFriends) => (
            <label key={String(forFriends)} className={styles.chip}>
              <input
                type="radio"
                name="visibility"
                checked={visible === forFriends}
                onChange={() => setVisible(forFriends)}
              />
              <span>{t(forFriends ? 'friends' : 'onlyMe')}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {commonError ? (
        <p className={styles.error} role="alert">
          {errorMessage(save.error)}
        </p>
      ) : null}

      <div className={styles.actions}>
        <Button type="submit" disabled={save.isPending}>
          {t('common:actions.save')}
        </Button>
        <Button variant="secondary" onClick={onDone} disabled={save.isPending}>
          {t('common:actions.cancel')}
        </Button>
      </div>
    </form>
  )
}
