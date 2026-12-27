import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { formatNearDate, formatRemaining } from '../../shared/i18n/formatDate'
import { WaxSeal } from '../../shared/ui'
import { cityName } from '../city'
import { lettersPaths } from '../letters/paths'
import type { FlyingLetter } from './deskLetters'
import styles from './desk.module.css'
import { ZoneHeader } from './ZoneHeader'

const SEAL_GLYPHS = ['✧', '✿', '❦'] as const

/**
 * Летящие письма. Когда прилетит, знает только отправитель: у конверта ко мне этого времени
 * нет в ответе сервера, и экран честно говорит, что это сюрприз.
 */
export function FlyingZone({ letters, now }: { letters: FlyingLetter[]; now: number }) {
  const { t, i18n } = useTranslation('desk')

  function timer({ deliverAt }: FlyingLetter): string {
    if (deliverAt === null) return t('flying.surprise')
    const left = formatRemaining(deliverAt, i18n.language, now)
    if (left === null) return t('flying.landing')
    return t('flying.timer', {
      left,
      when: formatNearDate(deliverAt, i18n.language, now, true),
    })
  }

  function name({ direction, username }: FlyingLetter): string {
    if (direction === 'self') return t('toSelf')
    if (direction === 'incoming') {
      return t('from', { username: username ?? t('letters:letter.unknownSender') })
    }
    return username ? t('to', { username }) : t('letters:letter.noRecipient')
  }

  return (
    <section className={styles.flyingZone} aria-labelledby="desk-flying">
      <ZoneHeader
        id="desk-flying"
        glyph="✿"
        title={t('flying.title')}
        meta={t('flying.count', { count: letters.length })}
      />

      {letters.length === 0 ? (
        <p className={styles.zoneEmpty}>{t('flying.empty')}</p>
      ) : (
        <ul className={styles.flyingList}>
          {letters.map((letter, index) => (
            <li key={letter.id} className={styles.flyingItem}>
              <Link to={lettersPaths.letter(letter.id)} className={styles.envelope}>
                <span className={styles.miniEnvelope} aria-hidden="true">
                  <WaxSeal small glyph={SEAL_GLYPHS[index % SEAL_GLYPHS.length]} />
                </span>
                <span className={styles.envelopeBody}>
                  <span className={styles.envelopeTop}>
                    <span className={styles.envelopeName}>{name(letter)}</span>
                    {letter.direction === 'self' ? null : (
                      <span className={styles.envelopeDirection}>
                        {t(`flying.${letter.direction}`)}
                      </span>
                    )}
                  </span>
                  {letter.senderCity && letter.recipientCity ? (
                    <span className={styles.envelopeRoute}>
                      {t('letters:letter.path', {
                        from: cityName(letter.senderCity, i18n.language),
                        to: cityName(letter.recipientCity, i18n.language),
                      })}
                    </span>
                  ) : null}
                  <span className={styles.envelopeTimer}>
                    <span className={styles.timerGlyph} aria-hidden="true">
                      ✧
                    </span>
                    {timer(letter)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
