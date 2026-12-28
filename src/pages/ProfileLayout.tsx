import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'

import { cityName } from '../features/city'
import { profilePaths } from '../features/friends/paths'
import { useSession } from '../features/session'
import { formatDate } from '../shared/i18n/formatDate'
import { WaxSeal } from '../shared/ui'
import styles from './ProfileLayout.module.css'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab

/**
 * Профиль: кто я — всегда сверху, под ним вкладки. «Друзья» — те, кто уже рядом, и заявки ко
 * мне; «Поиск» — кого я зову; «О себе» — моя анкета; «Настройки» — город и выход. Вкладка — адрес, а не состояние.
 */
export function ProfileLayout() {
  const { t, i18n } = useTranslation('friends')
  const { user } = useSession()

  if (!user) return null

  const name = user.username ?? String(user.id)

  return (
    <div>
      <header className={styles.person}>
        <WaxSeal glyph={name.charAt(0).toUpperCase()} />
        <div className={styles.about}>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.facts}>
            <span>{user.city ? cityName(user.city, i18n.language) : t('city:none')}</span>
            <span>{t('profile.since', { date: formatDate(user.created_at, i18n.language) })}</span>
          </p>
        </div>
      </header>

      <nav className={styles.tabs} aria-label={t('profile.label')}>
        <NavLink to={profilePaths.friends} end preventScrollReset className={tabClass}>
          {t('profile.friends')}
        </NavLink>
        <NavLink to={profilePaths.search} preventScrollReset className={tabClass}>
          {t('profile.search')}
        </NavLink>
        <NavLink to={profilePaths.about} preventScrollReset className={tabClass}>
          {t('profile.about')}
        </NavLink>
        <NavLink to={profilePaths.settings} preventScrollReset className={tabClass}>
          {t('profile.settings')}
        </NavLink>
      </nav>

      <Outlet />
    </div>
  )
}
