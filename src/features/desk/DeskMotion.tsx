import { Component, createRef } from 'react'
import type { ReactNode } from 'react'

import { prefersStillness } from '../../shared/ui/prefersStillness'
import type { DeskLetters } from './deskLetters'
import { deskItem, deskKeys } from './deskItem'

const EASE = 'cubic-bezier(0.4, 0, 0.15, 1)'
const FLIGHT_MS = 850
const SLIDE_MS = 550
const FADE_MS = 280

/** Без наклона — той же записью, что у `tilt`, чтобы браузер плавно вёл одно в другое. */
const FLAT = 'matrix(1, 0, 0, 1, 0, 0)'

interface Snapshot {
  rect: DOMRect
  /** Копия с размером оригинала: ей доигрывают то, чего на столе уже нет. */
  ghost: HTMLElement
}

type Before = Map<string, Snapshot>

interface DeskMotionProps {
  className?: string
  letters: DeskLetters | null
  children: ReactNode
}

function composition({ arrived, flying, drafts }: DeskLetters): string {
  return [arrived, flying, drafts]
    .map((zone) => zone.map((letter) => letter.id).join(','))
    .join('|')
}

/** Наклон из стилей: анимация заменяет `transform` целиком, поэтому его дописываем сами. */
function tilt(element: HTMLElement): string {
  const { transform } = getComputedStyle(element)
  return transform === 'none' ? FLAT : transform
}

function wasInStack(key: string, before: Before): boolean {
  const { top, under } = deskKeys
  const zone = [top(''), under('')].find((prefix) => key.startsWith(prefix))
  if (zone === undefined) return false
  const letter = key.slice(zone.length)
  return before.has(top(letter)) || before.has(under(letter))
}

const center = (rect: DOMRect) => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
})

/**
 * Перестановки на столе — движением, а не скачком. Когда меняется состав писем, прилетевший
 * конверт долетает до стопки и по дороге раскрывается письмом, соседи съезжают на новые места,
 * исчезнувшее гаснет, новое проявляется (docs/specs/module-desk.md).
 *
 * Класс, а не хук: положение «до» точно известно только в `getSnapshotBeforeUpdate`, перед
 * самой правкой DOM. Что двигать, помечено атрибутом из `deskItem`; вложенных меток нет.
 */
export class DeskMotion extends Component<DeskMotionProps> {
  private root = createRef<HTMLDivElement>()
  private running: Animation[] = []
  private ghosts: HTMLElement[] = []

  getSnapshotBeforeUpdate(previous: DeskMotionProps): Before | null {
    const root = this.root.current
    const { letters } = this.props
    if (!root || !letters || !previous.letters || letters === previous.letters) return null
    if (composition(letters) === composition(previous.letters)) return null
    // В jsdom анимаций нет — там письма просто меняют место.
    if (typeof root.animate !== 'function' || prefersStillness()) return null

    const before: Before = new Map()
    for (const [key, element] of this.items(root)) {
      const ghost = element.cloneNode(true) as HTMLElement
      ghost.style.width = `${element.offsetWidth}px`
      ghost.style.height = `${element.offsetHeight}px`
      before.set(key, { rect: element.getBoundingClientRect(), ghost })
    }
    return before
  }

  componentDidUpdate(_props: DeskMotionProps, _state: unknown, before: Before | null) {
    const root = this.root.current
    if (!before || !root) return

    // Прошлое движение могло не закончиться: новое начинается с видимого места.
    this.stop()

    const after = this.items(root)
    const top = [...after].find(([key]) => key.startsWith(deskKeys.top('')))
    const landed = new Set(this.props.letters?.arrived.map((letter) => letter.id))
    let landing: { envelope: Snapshot; card: HTMLElement } | null = null

    for (const [key, snapshot] of before) {
      if (after.has(key)) continue
      const id = key.startsWith(deskKeys.flying('')) ? key.slice(deskKeys.flying('').length) : null
      if (id === null || !landed.has(id) || !top) {
        this.fadeOut(root, snapshot)
        continue
      }
      const [topKey, card] = top
      const opens = topKey === deskKeys.top(id)
      this.fly(root, snapshot, card)
      if (opens) landing = { envelope: snapshot, card }
    }

    for (const [key, element] of after) {
      if (element === landing?.card) this.unfold(landing.envelope, element)
      // Верхнее письмо стало нижним или наоборот: оно тут и лежало, поверх гаснет его копия.
      else if (!before.has(key) && wasInStack(key, before)) continue
      else this.settle(element, before.get(key))
    }
  }

  componentWillUnmount() {
    this.stop()
  }

  private items(root: HTMLElement): Map<string, HTMLElement> {
    const found = root.querySelectorAll<HTMLElement>(`[${deskItem.attribute}]`)
    return new Map(
      [...found].map((element) => [element.getAttribute(deskItem.attribute) ?? '', element]),
    )
  }

  private stop() {
    this.running.forEach((animation) => animation.cancel())
    this.ghosts.forEach((ghost) => ghost.remove())
    this.running = []
    this.ghosts = []
  }

  private play(element: HTMLElement, keyframes: Keyframe[], duration: number, easing = EASE) {
    const animation = element.animate(keyframes, { duration, easing, fill: 'backwards' })
    this.running.push(animation)
    return animation
  }

  /** Кладёт копию ровно туда, где был оригинал, и убирает её, когда движение закончилось. */
  private place(root: HTMLElement, { rect, ghost }: Snapshot, play: () => Animation) {
    const origin = root.getBoundingClientRect()
    const middle = center(rect)
    ghost.removeAttribute(deskItem.attribute)
    ghost.setAttribute('aria-hidden', 'true')
    ghost.setAttribute('inert', '')
    // Стили — на самом элементе: у письма свои `position` и отступы, и копия осталась бы в потоке.
    Object.assign(ghost.style, {
      position: 'absolute',
      zIndex: '4',
      right: 'auto',
      bottom: 'auto',
      margin: '0',
      listStyle: 'none',
      pointerEvents: 'none',
    })
    ghost.style.left = `${middle.x - origin.left - parseFloat(ghost.style.width) / 2}px`
    ghost.style.top = `${middle.y - origin.top - parseFloat(ghost.style.height) / 2}px`
    root.append(ghost)
    this.ghosts.push(ghost)
    const remove = () => ghost.remove()
    play().finished.then(remove, remove)
  }

  private fadeOut(root: HTMLElement, snapshot: Snapshot) {
    this.place(root, snapshot, () =>
      this.play(snapshot.ghost, [{ opacity: 1 }, { opacity: 0 }], FADE_MS),
    )
  }

  /** Конверт летит к стопке, вырастая до ширины письма, и по дороге открывает его. */
  private fly(root: HTMLElement, snapshot: Snapshot, card: HTMLElement) {
    const from = center(snapshot.rect)
    const to = center(card.getBoundingClientRect())
    const scale = card.offsetWidth / parseFloat(snapshot.ghost.style.width)
    this.place(root, snapshot, () => {
      this.play(
        snapshot.ghost,
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.25 },
          { opacity: 0, offset: 0.55 },
          { opacity: 0 },
        ],
        FLIGHT_MS,
        'linear',
      )
      return this.play(
        snapshot.ghost,
        [
          { transform: `translate(0, 0) scale(1) ${FLAT}` },
          {
            transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${scale}) ${tilt(card)}`,
          },
        ],
        FLIGHT_MS,
      )
    })
  }

  /**
   * Письмо проделывает тот же путь под конвертом, сложенное до его высоты, и разворачивается.
   * Оно непрозрачно всю дорогу: видно одну бумагу, а не две просвечивающие.
   */
  private unfold({ rect, ghost }: Snapshot, card: HTMLElement) {
    const from = center(rect)
    const to = center(card.getBoundingClientRect())
    const scale = parseFloat(ghost.style.width) / card.offsetWidth
    const folded = Math.max(0, (card.offsetHeight - parseFloat(ghost.style.height) / scale) / 2)
    this.play(
      card,
      [
        {
          transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${scale}) ${FLAT}`,
        },
        { transform: `translate(0, 0) scale(1) ${tilt(card)}` },
      ],
      FLIGHT_MS,
    )
    // За край — чтобы в конце тень письма не была обрезана.
    this.play(
      card,
      [
        { clipPath: `inset(${folded}px 0px)` },
        { clipPath: `inset(${folded}px 0px)`, offset: 0.15 },
        { clipPath: 'inset(-60px -60px)' },
      ],
      FLIGHT_MS,
    )
  }

  /** Оставшееся съезжает со старого места, новое проявляется. */
  private settle(element: HTMLElement, before: Snapshot | undefined) {
    if (!before) {
      this.play(element, [{ opacity: 0 }, {}], SLIDE_MS)
      return
    }
    const now = element.getBoundingClientRect()
    const x = before.rect.left - now.left
    const y = before.rect.top - now.top
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return
    const base = tilt(element)
    this.play(
      element,
      [
        { transform: `translate(${x}px, ${y}px) ${base}` },
        { transform: `translate(0, 0) ${base}` },
      ],
      SLIDE_MS,
    )
  }

  render() {
    return (
      <div ref={this.root} className={this.props.className}>
        {this.props.children}
      </div>
    )
  }
}
