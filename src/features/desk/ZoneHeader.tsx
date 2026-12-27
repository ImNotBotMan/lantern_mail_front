import styles from './desk.module.css'

interface ZoneHeaderProps {
  id: string
  glyph: string
  title: string
  meta?: string
}

export function ZoneHeader({ id, glyph, title, meta }: ZoneHeaderProps) {
  return (
    <div className={styles.zoneHeader}>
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
