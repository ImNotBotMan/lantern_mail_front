import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import type { LetterResponse } from '../../api'
import { formatNearDate } from '../../shared/i18n/formatDate'
import { LinkButton, usePhone } from '../../shared/ui'
import { lettersPaths } from '../letters/paths'
import { useSession } from '../session'
import styles from './desk.module.css'
import { deskItem } from './deskItem'
import { ZoneHeader } from './ZoneHeader'

/** Столько записок помещается в ряд; остальные — в отправленных. */
const VISIBLE_DRAFTS = 3

export function DraftsZone({ letters, now }: { letters: LetterResponse[]; now: number }) {
  const { t, i18n } = useTranslation('desk')
  const { user } = useSession()
  // На телефоне «Написать» всегда под рукой — в нижней панели.
  const phone = usePhone()
  const hidden = letters.length - VISIBLE_DRAFTS

  function recipient({ recipient_username: username }: LetterResponse): string {
    if (username === null) return t('letters:letter.noRecipient')
    return username === user?.username ? t('toSelf') : t('to', { username })
  }

  return (
    <section aria-labelledby="desk-drafts" {...deskItem('drafts')}>
      <ZoneHeader
        id="desk-drafts"
        glyph="✒"
        title={t('drafts.title')}
        meta={t('drafts.count', { count: letters.length })}
      />

      {letters.length > 0 ? (
        <ul className={styles.drafts}>
          {letters.slice(0, VISIBLE_DRAFTS).map((letter) => {
            const sealed = letter.status === 'sealed'
            return (
              <li key={letter.id} className={styles.draftItem}>
                <Link
                  to={sealed ? lettersPaths.letter(letter.id) : lettersPaths.editLetter(letter.id)}
                  className={styles.draft}
                >
                  <span>
                    <span className={styles.draftTo}>{recipient(letter)}</span>
                    <span className={styles.draftSnippet}>{letter.body || t('drafts.blank')}</span>
                  </span>
                  <span
                    className={
                      sealed ? `${styles.draftStatus} ${styles.draftSealed}` : styles.draftStatus
                    }
                  >
                    {sealed
                      ? t('drafts.sealed')
                      : t('drafts.draft', {
                          when: formatNearDate(letter.created_at, i18n.language, now),
                        })}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}

      <div className={styles.draftActions}>
        {phone ? null : (
          <LinkButton to={lettersPaths.newLetter} variant="primary">
            <span aria-hidden="true">✒</span>
            {t('letters:sent.new')}
          </LinkButton>
        )}
        {hidden > 0 ? (
          <Link to={lettersPaths.sent} className={styles.deskLink}>
            {t('drafts.more', { count: hidden })}
          </Link>
        ) : null}
      </div>
    </section>
  )
}
