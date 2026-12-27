import styles from './desk.module.css'
import { deskItem } from './deskItem'

interface ZoneHeaderProps {
  id: string
  glyph: string
  title: string
  meta?: string
  /** Заголовок двигается сам, а не вместе с зоной. */
  motionKey?: string
}

export function ZoneHeader({ id, glyph, title, meta, motionKey }: ZoneHeaderProps) {
  return (
    <div className={styles.zoneHeader} {...(motionKey ? deskItem(motionKey) : {})}>
      <h2 className={styles.zoneTitle} id={id}>
        <span className={styles.zoneGlyph} aria-hidden="true">
          {glyph}
        </span>
        {title}
      </h2>
      {meta ? <span className={styles.zoneMeta}>{meta}</span> : null}
    </div>
  )
}
