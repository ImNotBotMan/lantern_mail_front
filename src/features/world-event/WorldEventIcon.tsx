import type { ReactNode } from 'react'

import styles from './worldEvent.module.css'

const wind = (
  <>
    <path d="M3 12 H19 a4 4 0 1 0 -4 -4" />
    <path d="M3 17 H25 a3.5 3.5 0 1 1 -3.5 3.5" />
    <path d="M7 22 H14 a3 3 0 1 1 -3 3" />
  </>
)

const bird = 'c2.5 -3 5 -3 6 0 c1 -3 3.5 -3 6 0'

/** Рисунки по коду события из каталога сервера (docs/world-events.md монорепо). */
const DRAWINGS: Record<string, ReactNode> = {
  fog: (
    <>
      <path d="M4 10 q4 -3 8 0 t8 0 t8 0" />
      <path d="M7 16 q3.5 -3 7 0 t7 0 t6 -1" />
      <path d="M4 22 q4 -3 8 0 t8 0 t8 0" />
    </>
  ),
  clear_night: (
    <>
      <path d="M12 5 l1.6 4.4 L18 11 l-4.4 1.6 L12 17 l-1.6 -4.4 L6 11 l4.4 -1.6 Z" />
      <path d="M23 6 v4 M21 8 h4 M24 15 v3 M22.5 16.5 h3" />
      <path d="M3 26 q7 -6 13 -2 t13 0" />
    </>
  ),
  rain: (
    <>
      <path d="M9 18 a5 5 0 0 1 0.5 -10 a7 7 0 0 1 13 2 a4 4 0 0 1 0.5 8 Z" />
      <path d="M10 22 l-1.5 4 M16 22 l-1.5 4 M22 22 l-1.5 4" />
    </>
  ),
  rainbow: (
    <>
      <path d="M3 24 a13 13 0 0 1 26 0" />
      <path d="M7.5 24 a8.5 8.5 0 0 1 17 0" />
      <path d="M12 24 a4 4 0 0 1 8 0" />
    </>
  ),
  moths: (
    <>
      <path d="M16 11 v13 M16 11 q-1 -4 -4 -5 M16 11 q1 -4 4 -5" />
      <path d="M16 13 C11 7, 4 8, 4 12 C4 17, 11 19, 16 18" />
      <path d="M16 13 C21 7, 28 8, 28 12 C28 17, 21 19, 16 18" />
      <path d="M16 18 C11 19, 9 22, 11 25 C14 25, 16 22, 16 18 C16 22, 18 25, 21 25 C23 22, 21 19, 16 18" />
    </>
  ),
  fireflies: (
    <>
      <circle cx="10" cy="11" r="2" />
      <path d="M10 5.5 v1.5 M10 15 v1.5 M4.5 11 H6 M14 11 h1.5" />
      <circle cx="22" cy="20" r="2" />
      <path d="M22 14.5 v1.5 M22 24 v1.5 M16.5 20 H18 M26 20 h1.5" />
      <path d="M23 7 v0.1 M8 24 v0.1" strokeWidth="2.4" />
    </>
  ),
  headwind: <g transform="translate(32 0) scale(-1 1)">{wind}</g>,
  tailwind: wind,
  sleeping_cat: (
    <>
      <path d="M8 23 C3 17, 10 10, 18 11 C27 12, 30 20, 25 24 C21 26, 12 26, 8 23 Z" />
      <path d="M7 21 C5 18, 6 15, 8 14 L8.5 11 L11.5 13.5 L15 12 L15 15.5 C17 19, 13 23, 9 22" />
      <path d="M9 18 q1 1 2 0 M12.5 17.5 q1 1 2 0" />
      <path d="M22 8 h3 l-3 3.5 h3" />
    </>
  ),
  guide_cat: (
    <>
      <path d="M11 26 C10 20, 11 17, 13 14 C10 12, 10 9, 11 5 L14 7.5 H17 L20 5 C21 9, 21 12, 18 14 C21 17, 22 21, 21 26 Z" />
      <path d="M21 25 C27 26, 28 21, 25 18" />
      <path d="M4 26 H28" />
    </>
  ),
  lanterns_out: (
    <>
      <path d="M13 6 a3 3 0 0 1 6 0" />
      <path d="M11 10 L13 7 H19 L21 10 Z M11 10 V23 H21 V10 M9.5 23 H22.5 V26 H9.5 Z" />
      <path d="M16 19 v-2 q-2 -1.5 0 -3.5" strokeOpacity="0.55" />
    </>
  ),
  full_moon: (
    <>
      <circle cx="16" cy="16" r="10" />
      <circle cx="12.5" cy="13" r="2" />
      <circle cx="19.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="10.5" r="1" />
    </>
  ),
  wrong_turn: (
    <>
      <path d="M16 4 V28 M12 28 H20" />
      <path d="M16 7 H25 L28 9.5 L25 12 H16 Z" />
      <path d="M16 15 H7 L4 17.5 L7 20 H16 Z" />
    </>
  ),
  secret_path: (
    <>
      <path d="M9 27 C20 24, 22 21, 15 18 C9 15, 12 12, 18 11" strokeDasharray="2.5 2.5" />
      <path d="M22 13 L26 4 L30 13 Z M26 13 v2.5" />
      <path d="M3 18 L6 11 L9 18 Z M6 18 v2" />
    </>
  ),
  bird_flock: (
    <>
      <path d={`M10 9 ${bird}`} />
      <path d={`M3 17 ${bird}`} />
      <path d={`M17 17 ${bird}`} />
      <path d={`M10 25 ${bird}`} />
    </>
  ),
  cranes: (
    <>
      <path d="M3 9 L8 11 L12 18 L20 20 L29 15 L22 23 L14 23 L10 18 L7 12.5 Z" />
      <path d="M12.5 18.5 L15 5 L20 20" />
      <path d="M22 23 L27 27" />
    </>
  ),
  starfall: (
    <>
      <path d="M10 16 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z" />
      <path d="M14 17 L25 5 M17 20 L27 11 M12 13 L18 6" />
    </>
  ),
  comet: (
    <>
      <circle cx="10" cy="22" r="4.5" />
      <path d="M8 17.5 C13 12, 20 7, 28 4 C24 11, 20 18, 14.5 23.5" />
      <path d="M14 18 L21 11" />
    </>
  ),
}

/** Новый код с сервера, которого клиент ещё не знает: просто звезда, а не пустое место. */
const UNKNOWN = <path d="M16 5 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" />

export function WorldEventIcon({ code }: { code: string }) {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {DRAWINGS[code] ?? UNKNOWN}
    </svg>
  )
}
