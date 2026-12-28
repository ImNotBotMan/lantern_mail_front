import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { profilePaths } from '../features/friends/paths'
import {
  isUnavailable,
  ProfileCard,
  useFriendProfile,
  useProfileOptions,
} from '../features/profile'
import { errorMessage } from '../shared/i18n/apiError'
import { EmptyState, ErrorState, LinkButton, Spinner, usePhone, WaxSeal } from '../shared/ui'
import styles from './AboutPage.module.css'

/** Анкета друга. На телефоне «Назад» — в шапке (`READING_SCREENS`). */
export function FriendProfilePage() {
  const { username = '' } = useParams()
  const { t } = useTranslation('profile')
  const phone = usePhone()
  const profile = useFriendProfile(username)
  const options = useProfileOptions()

  return (
    <div>
      <header className={styles.person}>
        <WaxSeal glyph={username.charAt(0).toUpperCase()} />
        <h1 className={styles.name}>{username}</h1>
      </header>

      {/* Ошибка важнее прежних данных: анкету могли закрыть, пока она была на экране. */}
      {isUnavailable(profile.error) ? (
        <EmptyState message={t('friendUnavailable')} />
      ) : profile.isError || options.isError ? (
        <ErrorState
          message={errorMessage(profile.error ?? options.error)}
          onRetry={() => {
            void profile.refetch()
            void options.refetch()
          }}
        />
      ) : profile.data && options.data ? (
        <ProfileCard profile={profile.data} options={options.data} city={profile.data.city} />
      ) : (
        <Spinner />
      )}

      {phone ? null : (
        <div className={styles.back}>
          <LinkButton to={profilePaths.friends}>{t('backToFriends')}</LinkButton>
        </div>
      )}
    </div>
  )
}
