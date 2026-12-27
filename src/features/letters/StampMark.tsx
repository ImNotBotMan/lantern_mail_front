import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { IncomingLetter, LetterResponse } from '../../api'
import { usePhone } from '../../shared/ui'
import styles from './letters.module.css'
import { StampCard, StampImage } from './StampCard'
import { StampCloseUp } from './StampCloseUp'
import { stampName } from './stampName'
import { useStamps } from './useStamps'

type StampedLetter = LetterResponse | IncomingLetter

/**
 * Марка, приложенная к письму: полная 3D-карточка в углу статьи, нажатие открывает одну
 * её картинку почти во весь экран поверх затемнения — без подписей и кнопок (Esc или клик мимо).
 * Видят её оба, но по-разному: отправитель всегда (это его письмо и его марка), получатель —
 * только после доставки, поэтому конверт в пути (`Envelope`) компонент не ставит, хотя id
 * в его ответе есть.
 *
 * Данные берутся из кэша `['stamps']` — того же, что у диалога запечатывания и вкладки
 * коллекции. Каталог не загружен — ничего не рисуем (без мигания); id есть, а вида в
 * каталоге нет — карточку собрать не из чего, остаётся маленькая заглушка без названия
 * и без крупного плана.
 */
export function StampMark({ letter }: { letter: StampedLetter }) {
  const { t, i18n } = useTranslation('letters')
  const stamps = useStamps()
  const [open, setOpen] = useState(false)
  const phone = usePhone()
  const markRef = useRef<HTMLButtonElement>(null)

  const stampId = letter.wrapper.stamp_id
  const stamp = stamps.data?.find((item) => item.id === stampId)

  if (stampId === null || !stamps.data) return null

  return (
    <>
      <span className={styles.letterStamp}>
        {stamp ? (
          <button
            ref={markRef}
            type="button"
            className={styles.stampOpen}
            aria-label={t('letter.stampOf', { name: stampName(stamp, i18n.language) })}
            onClick={() => setOpen(true)}
          >
            {phone ? (
              <StampImage stamp={stamp} />
            ) : (
              <StampCard affixed stamp={stamp} language={i18n.language} />
            )}
          </button>
        ) : (
          <span
            role="img"
            aria-label={t('letter.stamp')}
            className={`${styles.stampThumb} ${styles.stampPlaceholder}`}
          />
        )}
      </span>

      {open && stamp ? (
        <StampCloseUp
          stamp={stamp}
          title={stampName(stamp, i18n.language)}
          origin={markRef}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

/** Название и описание марки под текстом письма: на телефоне рядом с маркой им нет места. */
export function StampCaption({ letter }: { letter: StampedLetter }) {
  const { i18n } = useTranslation('letters')
  const stamp = useStamps().data?.find((item) => item.id === letter.wrapper.stamp_id)

  if (!stamp) return null

  return (
    <p className={styles.stampCaption}>
      <span className={styles.stampCaptionName}>{stampName(stamp, i18n.language)}</span>
      {stamp.description}
    </p>
  )
}
