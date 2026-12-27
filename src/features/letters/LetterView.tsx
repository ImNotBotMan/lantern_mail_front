import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

import type { IncomingLetter, LetterResponse } from '../../api'
import { usePhone } from '../../shared/ui'
import { WorldEventStory } from '../world-event'
import { CityPath } from './CityPath'
import { letterDates } from './dates'
import styles from './letters.module.css'
import { StampCaption, StampMark } from './StampMark'
import { StatusBadge } from './StatusBadge'

type Letter = LetterResponse | IncomingLetter

/**
 * Письмо целиком: отправитель видит все моменты, получатель — доставку и прочтение.
 * Ничего не досочиняется: если момента нет в ответе, нет и строки.
 * `fullScreen` — письмо занимает экран одно: на телефоне у него нет своей рамки внутри листа.
 */
export function LetterView({
  letter,
  fullScreen = false,
}: {
  letter: Letter
  fullScreen?: boolean
}) {
  const { t, i18n } = useTranslation('letters')
  const phone = usePhone()
  const dates = letterDates(letter, t, i18n.language)

  const party =
    letter.view === 'sender'
      ? t('letter.to', { username: letter.recipient_username ?? t('letter.noRecipient') })
      : t('letter.from', { username: letter.sender_username ?? t('letter.unknownSender') })

  return (
    // Марка занимает правый столбец, текст письма — левый; на узком экране карточка
    // переносится вниз. На телефоне марка маленькая, в правом верхнем углу, как на конверте,
    // а её название и описание — под текстом. Без марки раскладка не меняется.
    <article className={fullScreen ? `${styles.letter} ${styles.fullScreen}` : styles.letter}>
      {phone ? <StampMark letter={letter} /> : null}
      <div className={styles.letterMain}>
        <header className={styles.letterHeader}>
          <span className={styles.party}>{party}</span>
          <StatusBadge status={letter.status} />
        </header>

        <CityPath senderCity={letter.sender_city} recipientCity={letter.recipient_city} />

        {dates.length > 0 ? (
          <dl className={styles.dates}>
            {dates.map((row) => (
              <Fragment key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </Fragment>
            ))}
          </dl>
        ) : null}

        <p className={styles.body}>{letter.body}</p>
        {letter.world_event ? <WorldEventStory event={letter.world_event} /> : null}
      </div>

      {phone ? <StampCaption letter={letter} /> : <StampMark letter={letter} />}
    </article>
  )
}
