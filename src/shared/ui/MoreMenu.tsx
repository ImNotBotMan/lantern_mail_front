import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from './Button'
import styles from './MoreMenu.module.css'

interface MoreMenuProps {
  /** О чём меню: «Ещё: anna» — кнопок «…» на экране бывает несколько. */
  subject?: string
  /** Куда раскрывать: у кнопки внизу экрана снизу места нет. */
  side?: 'top' | 'bottom'
  disabled?: boolean
  items: { label: string; onSelect: () => void }[]
}

/** Кнопка «…» с редкими и опасными действиями, которым не место на виду на узком экране. */
export function MoreMenu({ subject, side = 'bottom', disabled, items }: MoreMenuProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <span ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.toggle}
        aria-label={subject ? t('actions.moreAbout', { subject }) : t('actions.more')}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">•••</span>
      </button>
      {open ? (
        <span className={`${styles.panel} ${styles[side]}`}>
          {items.map((item) => (
            <Button
              key={item.label}
              variant="danger"
              className={styles.item}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
            >
              {item.label}
            </Button>
          ))}
        </span>
      ) : null}
    </span>
  )
}
