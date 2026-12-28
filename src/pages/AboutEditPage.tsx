import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { profilePaths } from '../features/friends/paths'
import { ProfileForm, useMyProfile, useProfileOptions } from '../features/profile'
import { errorMessage } from '../shared/i18n/apiError'
import { ErrorState, Spinner } from '../shared/ui'
import styles from './AboutPage.module.css'

/** Форма анкеты внутри вкладки «О себе». */
export function AboutEditPage() {
  const { t } = useTranslation('profile')
  const navigate = useNavigate()
  const profile = useMyProfile()
  const options = useProfileOptions()

  return (
    <section className={styles.section}>
      <h2>{t('editTitle')}</h2>

      {profile.data && options.data ? (
        <ProfileForm
          profile={profile.data}
          options={options.data}
          onDone={() => void navigate(profilePaths.about, { replace: true })}
        />
      ) : profile.isError || options.isError ? (
        <ErrorState
          message={errorMessage(profile.error ?? options.error)}
          onRetry={() => {
            void profile.refetch()
            void options.refetch()
          }}
        />
      ) : (
        <Spinner />
      )}
    </section>
  )
}
