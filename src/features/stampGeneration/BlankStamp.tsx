import styles from './stampGeneration.module.css'

/**
 * Чистая марка: зубцы, рамка и набросок фонаря. Пока марка рисуется (`drawing`), набросок
 * обводится пером снова и снова. Украшение: смысл говорит текст рядом.
 */
export function BlankStamp({ drawing = false }: { drawing?: boolean }) {
  return (
    <div className={styles.blankShadow} aria-hidden="true">
      <div className={drawing ? `${styles.blank} ${styles.drawing}` : styles.blank}>
        <svg viewBox="0 0 150 200" fill="none" stroke="currentColor" strokeLinecap="round">
          <rect x="14" y="14" width="122" height="172" rx="2" pathLength="1" />
          <path d="M22 60 C22 34, 44 22, 75 22 C106 22, 128 34, 128 60 V178 H22 Z" pathLength="1" />
          <path d="M64 62 C64 48, 86 48, 86 62" pathLength="1" />
          <path d="M55 78 L75 62 L95 78 Z" pathLength="1" />
          <path d="M58 78 L54 128 H96 L92 78" pathLength="1" />
          <path d="M48 128 H102 L98 138 H52 Z" pathLength="1" />
          <path d="M75 120 C64 112, 70 102, 75 92 C80 102, 86 112, 75 120 Z" pathLength="1" />
          <path d="M22 160 C46 146, 62 168, 86 156 C104 147, 116 154, 128 150" pathLength="1" />
          <path d="M38 46 L38 52 M35 49 L41 49 M112 46 L112 52 M109 49 L115 49" pathLength="1" />
        </svg>
      </div>
    </div>
  )
}
