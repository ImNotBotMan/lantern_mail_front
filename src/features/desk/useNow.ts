import { useEffect, useState } from 'react'

const TICK_MS = 60_000

/** Текущее время с шагом в минуту: «сегодня» и «завтра» на столе не должны устаревать. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [])

  return now
}
