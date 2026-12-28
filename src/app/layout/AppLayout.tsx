import { useTranslation } from 'react-i18next'
import { Link, matchPath, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'

import { chatsPaths, useChatEvents } from '../../features/chats'
import { deskPath } from '../../features/desk/paths'
import { profilePaths } from '../../features/friends/paths'
import { lettersPaths } from '../../features/letters/paths'
import { LanguageSwitch, LinkButton, usePhone } from '../../shared/ui'
import styles from './AppLayout.module.css'
import { PhoneBack, PhoneHeader, PhoneTabs } from './PhoneChrome'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink

/**
 * Экраны, где человек читает или пишет: на телефоне бумага идёт от края до края,
 * а вместо логотипа сверху «Назад». Разделы внизу остаются.
 * Значение — куда вести «Назад», если экран открыли по прямой ссылке.
 */
const READING_SCREENS = [
  { path: '/letters/:id', fallback: deskPath },
  { path: '/letters/:id/edit', fallback: deskPath },
  { path: '/chats/:id', fallback: chatsPaths.list },
  { path: '/profile/friends/:username', fallback: profilePaths.friends },
  { path: '/collection/new', fallback: '/collection' },
  { path: '/collection/new/:id', fallback: '/collection' },
]

function DesktopHeader() {
  const { t } = useTranslation()

  return (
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
          <NavLink to={profilePaths.friends} className={navClass}>
            {t('nav.profile')}
          </NavLink>
        </nav>
        <LanguageSwitch />
      </div>
    </header>
  )
}

/**
 * Layout продукта живёт ровно тогда, когда сессия открыта и город выбран (его держат guard'ы),
 * поэтому realtime-шина подключается здесь один раз и закрывается вместе с выходом.
 *
 * Стол занимает экран сам; остальные экраны лежат на одном листе бумаги, а «Написать письмо»
 * — над ним (на столе своя кнопка, docs/specs/module-desk.md). На телефоне разделы и «Написать»
 * — в нижней панели, она видна на каждом экране (docs/specs/module-i18n-ui.md).
 */
export function AppLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const phone = usePhone()
  useChatEvents()

  const onDesk = matchPath({ path: deskPath, end: true }, pathname) !== null
  const reading = phone && READING_SCREENS.find(({ path }) => matchPath(path, pathname))
  const layoutClass = reading ? `${styles.layout} ${styles.reading}` : styles.layout

  // Место `main` в дереве одно при любой ширине: поворот телефона не должен пересоздать
  // редактор и потерять несохранённый текст.
  return (
    <div className={layoutClass}>
      {reading ? (
        <PhoneBack fallback={reading.fallback} />
      ) : phone ? (
        <PhoneHeader />
      ) : (
        <DesktopHeader />
      )}
      <main className={styles.main}>
        {onDesk ? (
          <Outlet />
        ) : (
          <>
            {phone ? null : (
              <div className={styles.compose}>
                <LinkButton to={lettersPaths.newLetter} variant="primary">
                  {t('letters:sent.new')}
                </LinkButton>
              </div>
            )}
            <div className={styles.sheet}>
              <Outlet />
            </div>
          </>
        )}
      </main>
      {phone ? <PhoneTabs /> : null}
      <ScrollRestoration />
    </div>
  )
}
