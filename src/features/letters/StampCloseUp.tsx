import { useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card'

import type { Stamp } from '../../api'
import { Dialog } from '../../shared/ui'
import { StampImage } from './StampCard'
import { STAMP_IMAGE_ATTRIBUTE } from './stampImageAttribute'

const FLIGHT: KeyframeAnimationOptions = {
  duration: 480,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  fill: 'both',
}

/** Преобразование, которое кладёт крупную марку ровно на место миниатюры. */
function onto(target: DOMRect, source: DOMRect): string {
  const x = source.left + source.width / 2 - (target.left + target.width / 2)
  const y = source.top + source.height / 2 - (target.top + target.height / 2)
  return `translate(${x}px, ${y}px) scale(${source.width / target.width})`
}

function prefersStillness(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

interface StampCloseUpProps {
  stamp: Stamp
  title: string
  /** Элемент с миниатюрой: из неё марка вылетает и в неё же возвращается. */
  origin: RefObject<HTMLElement | null>
  onClose: () => void
}

/**
 * Крупный план марки: картинка плавно вырастает из миниатюры почти во весь экран, наклоняется
 * за курсором так же, как карточка, а при закрытии улетает обратно. На время показа миниатюра
 * скрыта — марка одна, её «взяли в руки». При «уменьшить движение» — без полёта и наклона.
 */
export function StampCloseUp({ stamp, title, origin, onClose }: StampCloseUpProps) {
  const flightRef = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)

  const thumbnail = () =>
    origin.current?.querySelector<HTMLElement>(`[${STAMP_IMAGE_ATTRIBUTE}]`) ?? null

  useLayoutEffect(() => {
    const flight = flightRef.current
    const source = thumbnail()
    if (!flight || !source) return

    // В jsdom анимаций нет — там крупный план просто появляется.
    if (typeof flight.animate === 'function' && !prefersStillness()) {
      const from = onto(flight.getBoundingClientRect(), source.getBoundingClientRect())
      flight.animate([{ transform: from }, { transform: 'none' }], FLIGHT)
    }

    source.style.opacity = '0'
    return () => {
      source.style.opacity = ''
    }
    // Полёт запускается один раз — при открытии.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function close() {
    const flight = flightRef.current
    const source = thumbnail()
    if (closing) return
    if (!flight || !source || typeof flight.animate !== 'function' || prefersStillness()) {
      onClose()
      return
    }

    setClosing(true)
    // Наклон снимается по дороге, иначе марка сядет на место криво и дёрнется.
    flight.style.pointerEvents = 'none'
    flight.querySelectorAll<HTMLElement>('[style*="transform:"]').forEach((layer) => {
      layer.style.transform = 'none'
    })
    // Где марка сейчас: закрыть могли и посреди открытия.
    const current = getComputedStyle(flight).transform
    flight.getAnimations().forEach((animation) => animation.cancel())
    const back = onto(flight.getBoundingClientRect(), source.getBoundingClientRect())
    const landing = flight.animate([{ transform: current }, { transform: back }], {
      ...FLIGHT,
      duration: 360,
    })
    landing.finished.then(onClose, onClose)
  }

  return (
    <Dialog plain title={title} closing={closing} onClose={close}>
      <div ref={flightRef}>
        <CardContainer containerClassName="py-0">
          <CardBody className="h-auto w-auto">
            <CardItem translateZ={40}>
              <StampImage stamp={stamp} large />
            </CardItem>
          </CardBody>
        </CardContainer>
      </div>
    </Dialog>
  )
}
