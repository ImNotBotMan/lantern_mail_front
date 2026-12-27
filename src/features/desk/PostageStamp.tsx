import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { stampName } from '../letters/stampName'
import { useStamps } from '../letters/useStamps'
import styles from './desk.module.css'

/**
 * Погашенная марка на письме: картинка вида целиком, 3:4. Каталог не загружен или вида в нём
 * нет — марки не видно; у вида нет картинки — рисованная заглушка.
 */
export function PostageStamp({ stampId }: { stampId: number | null }) {
  const { i18n } = useTranslation()
  const stamps = useStamps()
  const [broken, setBroken] = useState(false)

  const stamp = stamps.data?.find((item) => item.id === stampId)
  if (!stamp) return null

  return (
    <span className={styles.stampWrap}>
      <svg className={styles.postmark} viewBox="0 0 44 28" fill="none" aria-hidden="true">
        <path d="M2 6 Q10 2, 18 6 T34 6 T42 6" stroke="currentColor" strokeWidth="1.2" />
        <path d="M2 14 Q10 10, 18 14 T34 14 T42 14" stroke="currentColor" strokeWidth="1.2" />
        <path d="M2 22 Q10 18, 18 22 T34 22 T42 22" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {stamp.image_url === null || broken ? (
        <span className={styles.stampBlank} aria-hidden="true">
          <span className={styles.stampBlankInner}>✿</span>
        </span>
      ) : (
        <img
          className={styles.stampImage}
          src={stamp.image_url}
          alt={stampName(stamp, i18n.language)}
          onError={() => setBroken(true)}
        />
      )}
    </span>
  )
}
