import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useMatch } from 'react-router-dom'

import { chatsPaths, useChatEvents } from '../../features/chats'
import { deskPath } from '../../features/desk/paths'
import { lettersPaths } from '../../features/letters/paths'
import { LinkButton } from '../../shared/ui'
import { LanguageSwitch } from './LanguageSwitch'
import styles from './AppLayout.module.css'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink

/**
 * Layout продукта живёт ровно тогда, когда сессия открыта и город выбран (его держат guard'ы),
 * поэтому realtime-шина подключается здесь один раз и закрывается вместе с выходом.
 *
 * Стол занимает экран сам; остальные экраны лежат на одном листе бумаги, а «Написать письмо»
 * — над ним (на столе своя кнопка, docs/specs/module-desk.md).
 */
export function AppLayout() {
  const { t } = useTranslation()
  const onDesk = useMatch({ path: deskPath, end: true }) !== null
  useChatEvents()

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Link to={deskPath} className={styles.brandMark}>
            <span className={styles.brandGlyph} aria-hidden="true">
              ✧
            </span>
            {t('app.name')}
          </Link>
          <span className={styles.motto}>{t('app.motto')}</span>
        </div>
        <div className={styles.tools}>
          <nav className={styles.nav} aria-label={t('nav.label')}>
            <NavLink to={deskPath} end className={navClass}>
              {t('nav.desk')}
            </NavLink>
            <NavLink to={chatsPaths.list} className={navClass}>
              {t('nav.chats')}
            </NavLink>
            <NavLink to="/collection" className={navClass}>
              {t('nav.collection')}
            </NavLink>
            <NavLink to="/friends" className={navClass}>
              {t('nav.friends')}
            </NavLink>
            <NavLink to="/account" className={navClass}>
              {t('nav.account')}
            </NavLink>
          </nav>
          <LanguageSwitch />
        </div>
      </header>
      <main className={styles.main}>
        {onDesk ? (
          <Outlet />
        ) : (
          <>
            <div className={styles.compose}>
              <LinkButton to={lettersPaths.newLetter} variant="primary">
                {t('letters:sent.new')}
              </LinkButton>
            </div>
            <div className={styles.sheet}>
              <Outlet />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
