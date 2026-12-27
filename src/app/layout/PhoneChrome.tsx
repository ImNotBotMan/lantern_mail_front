import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'

import { chatsPaths } from '../../features/chats'
import { deskPath } from '../../features/desk/paths'
import { profilePaths } from '../../features/friends/paths'
import { lettersPaths } from '../../features/letters/paths'
import { NavIcon } from './NavIcon'
import styles from './PhoneChrome.module.css'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab

/** Верхняя строка на телефоне: только логотип. Разделы — внизу, под большим пальцем. */
export function PhoneHeader() {
  const { t } = useTranslation()

  return (
    <header className={styles.header}>
      <Link to={deskPath} className={styles.brand}>
        <span className={styles.brandGlyph} aria-hidden="true">
          ✧
        </span>
        {t('app.name')}
      </Link>
    </header>
  )
}

/** Нижняя панель: четыре раздела и «Написать» посередине. Видна на всех экранах. */
export function PhoneTabs() {
  const { t } = useTranslation()

  return (
    <nav className={styles.tabs} aria-label={t('nav.label')}>
      <NavLink to={deskPath} end className={tabClass}>
        <NavIcon name="desk" />
        {t('nav.desk')}
      </NavLink>
      <NavLink to={chatsPaths.list} className={tabClass}>
        <NavIcon name="chats" />
        {t('nav.chats')}
      </NavLink>
      <NavLink
        to={lettersPaths.newLetter}
        end
        className={({ isActive }) =>
          isActive ? `${styles.tab} ${styles.tabActive}` : `${styles.tab} ${styles.write}`
        }
        aria-label={t('letters:sent.new')}
      >
        <span className={styles.writeSeal}>
          <NavIcon name="write" />
        </span>
        {t('nav.write')}
      </NavLink>
      <NavLink to="/collection" className={tabClass}>
        <NavIcon name="collection" />
        {t('nav.collection')}
      </NavLink>
      <NavLink to={profilePaths.friends} className={tabClass}>
        <NavIcon name="profile" />
        {t('nav.profile')}
      </NavLink>
    </nav>
  )
}

/** Строка над письмом, редактором и перепиской: вместо логотипа — путь назад. */
export function PhoneBack({ fallback }: { fallback: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { key } = useLocation()

  function back() {
    // Экран открыли по прямой ссылке: в истории приложения возвращаться некуда.
    if (key === 'default') navigate(fallback, { replace: true })
    else navigate(-1)
  }

  return (
    <header className={styles.backBar}>
      <button type="button" className={styles.back} onClick={back}>
        <NavIcon name="back" />
        {t('nav.back')}
      </button>
    </header>
  )
}
