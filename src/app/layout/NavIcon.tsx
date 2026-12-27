import type { ReactNode } from 'react'

/** Линейные значки нижней панели: тонкий штрих, как у пера на пустом столе. */
const SHAPES = {
  desk: (
    <>
      <path d="M9 6a3 3 0 0 1 6 0M7.5 8h9M8.5 8l-1 10h9l-1-10M6 20.5h12" />
      <path d="M12 10.5c1.7 1.9 1.7 4 0 5-1.7-1-1.7-3.1 0-5z" />
    </>
  ),
  chats: <path d="M3.5 6h17v12.5h-17zM3.5 7l8.5 6.5L20.5 7" />,
  write: (
    <path d="M19.5 4C12 5 8 9.5 7 16.5c5.5-.3 10-4 12.5-12.5zM4.5 20.5 7 16.5C9.5 12 12.5 9 16 7" />
  ),
  collection: (
    <>
      <path d="M5.5 3.5h13v17h-13z" strokeDasharray="2 1.33" />
      <path d="M8.5 7h7v10h-7z" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.5 20.5c.5-4.2 3.5-6.2 7.5-6.2s7 2 7.5 6.2" />
    </>
  ),
  back: <path d="M14.5 5 8 12l6.5 7" />,
} satisfies Record<string, ReactNode>

export type NavIconName = keyof typeof SHAPES

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {SHAPES[name]}
    </svg>
  )
}
