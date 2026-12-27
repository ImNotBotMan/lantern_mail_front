import styles from './WaxSeal.module.css'

interface WaxSealProps {
  glyph?: string
  small?: boolean
}

/** Сургучная печать — украшение бумаги: смысла не несёт, скринридер её не читает. */
export function WaxSeal({ glyph = '❦', small = false }: WaxSealProps) {
  return (
    <span className={small ? `${styles.seal} ${styles.small}` : styles.seal} aria-hidden="true">
      {glyph}
    </span>
  )
}
