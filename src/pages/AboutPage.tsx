import { useTranslation } from 'react-i18next'

import type { OwnProfile } from '../api'
import { profilePaths } from '../features/friends/paths'
import { ProfileCard, useMyProfile, useProfileOptions } from '../features/profile'
import { errorMessage } from '../shared/i18n/apiError'
import { EmptyState, ErrorState, LinkButton, Spinner } from '../shared/ui'
import styles from './AboutPage.module.css'

function isEmpty({ age, about, interests, languages }: OwnProfile): boolean {
  return age === null && !about && interests.length === 0 && languages.length === 0
}

/** Вкладка «О себе»: моя анкета такой, какой её увидит друг. */
export function AboutPage() {
  const { t } = useTranslation('profile')
  const profile = useMyProfile()
  const options = useProfileOptions()

  return (
    <section className={styles.section}>
      <h2>{t('title')}</h2>

      {profile.data && options.data ? (
        isEmpty(profile.data) ? (
          <>
            <EmptyState message={t('empty')} />
            <div className={styles.fill}>
              <LinkButton to={profilePaths.aboutEdit}>{t('fill')}</LinkButton>
            </div>
          </>
        ) : (
          <>
            <ProfileCard profile={profile.data} options={options.data} />
            <div className={styles.footer}>
              <span>{t(profile.data.visible_to_friends ? 'visibleToFriends' : 'visibleToMe')}</span>
              <LinkButton to={profilePaths.aboutEdit}>{t('edit')}</LinkButton>
            </div>
          </>
        )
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
