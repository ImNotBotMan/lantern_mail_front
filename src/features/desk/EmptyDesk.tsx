import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { LinkButton } from '../../shared/ui'
import { useFriends } from '../friends'
import { profilePaths } from '../friends/paths'
import { lettersPaths } from '../letters/paths'
import styles from './desk.module.css'

/** Поиск первого друга: сами результаты и заявки показывает вкладка «Поиск» профиля. */
function FriendShelf() {
  const { t } = useTranslation('desk')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  function search(event: FormEvent) {
    event.preventDefault()
    const username = query.trim().replace(/^@/, '')
    // Имя едет в состоянии перехода, а не в адресе: в истории браузера ему делать нечего.
    void navigate(profilePaths.search, { state: { search: username } })
  }

  return (
    <div className={styles.shelf}>
      <p className={styles.shelfText}>{t('empty.shelf')}</p>
      <form className={styles.shelfSearch} role="search" onSubmit={search}>
        <input
          type="search"
          className={styles.shelfInput}
          placeholder={t('empty.searchPlaceholder')}
          aria-label={t('empty.searchLabel')}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit" className={styles.searchButton}>
          {t('empty.search')}
        </button>
      </form>
    </div>
  )
}

/** Стол новичка: ни одного письма ни в одну сторону. */
export function EmptyDesk() {
  const { t } = useTranslation('desk')
  const friends = useFriends()

  return (
    <section className={styles.empty} aria-label={t('empty.label')}>
      <div className={styles.emptySheet}>
        <div className={styles.emptyFrame}>
          <svg
            className={styles.quill}
            viewBox="0 0 96 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M32 76 C28 88, 28 104, 38 110 L58 110 C68 104, 68 88, 64 76 Z" />
            <ellipse cx="48" cy="76" rx="16" ry="4" />
            <line x1="36" y1="92" x2="60" y2="92" strokeOpacity="0.45" />
            <path d="M46 76 C50 52, 62 28, 78 12 C64 16, 52 28, 46 46 C43 56, 43 66, 46 76 Z" />
            <path d="M46 76 C52 54, 62 34, 74 17" />
            <line x1="56" y1="36" x2="64" y2="33" strokeOpacity="0.5" />
            <line x1="51" y1="48" x2="59" y2="45" strokeOpacity="0.5" />
          </svg>
          <div className={styles.emptyCopy}>
            <p className={styles.emptyTitle}>{t('empty.title')}</p>
            <p className={styles.emptyHint}>{t('empty.hint')}</p>
            <LinkButton to={lettersPaths.newLetter} variant="primary">
              <span aria-hidden="true">✒</span>
              {t('empty.write')}
            </LinkButton>
          </div>
        </div>
      </div>

      {friends.data?.length === 0 ? <FriendShelf /> : null}
    </section>
  )
}
