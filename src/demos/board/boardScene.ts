// Draws the board as a sheet of 1,000 ink frames seen from an angle. A window
// of light moves across it. A frame the light touches rises and fills with its
// card, and empties again when the light has passed.
import { type Camera, cameraAt, type Projected, project } from './camera.ts'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  type BoardCard,
  CARD_HEIGHT,
  CARD_WIDTH,
  cardAt,
  cardPosition,
  GAP,
  type Status,
  TOTAL_CARDS,
} from './cards.ts'
import { createTour, type Point } from './tour.ts'

const MAX_PIXEL_RATIO = 2
const LIFT = 44
const RISE = 0.13
const FALL = 0.07
const CAMERA_PACE = 0.035
const FLOOD_PER_SECOND = 3600
const FLOOD_REACH = Math.hypot(BOARD_WIDTH, BOARD_HEIGHT)
const READABLE_SCALE = 0.42
const CARD_RADIUS = 10
const TITLE_LINE_LENGTH = 23

export type Light = Point & { width: number; height: number }

export type BoardScene = {
  setPlaying: (playing: boolean) => void
  setFar: (far: boolean) => void
  setFlood: (flood: boolean) => void
  setActive: (active: boolean) => void
  drag: (dx: number, dy: number) => void
  nudge: (dx: number, dy: number) => void
  stop: () => void
}

// The light covers whole cards: four by four on a wide stage, two by three on
// a phone.
export function lightSize(stageWidth: number): { width: number; height: number } {
  const columns = stageWidth < 700 ? 2 : 4
  const rows = stageWidth < 700 ? 3 : 4
  return {
    width: columns * (CARD_WIDTH + GAP) - GAP,
    height: rows * (CARD_HEIGHT + GAP) - GAP,
  }
}

// Touching the light at all is enough, so no card is ever half drawn.
export function isLit(index: number, light: Light): boolean {
  const { x, y } = cardPosition(index)
  return (
    x < light.x + light.width &&
    x + CARD_WIDTH > light.x &&
    y < light.y + light.height &&
    y + CARD_HEIGHT > light.y
  )
}

export function titleLines(title: string): string[] {
  const lines = ['']
  for (const word of title.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== '' && last.length + word.length + 1 > TITLE_LINE_LENGTH) lines.push(word)
    else lines[lines.length - 1] = last === '' ? word : `${last} ${word}`
  }
  return lines
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

type SceneOptions = { reducedMotion: boolean; onCount: (drawn: number) => void }

export function startBoardScene(
  canvas: HTMLCanvasElement,
  { reducedMotion, onCount }: SceneOptions,
): BoardScene | null {
  const maybeContext = canvas.getContext('2d')
  if (!maybeContext) return null
  const context: CanvasRenderingContext2D = maybeContext

  const styles = getComputedStyle(canvas)
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback
  const ink = read('--ink', '#16140f')
  const faint = read('--ink-faint', '#696458')
  const paper = read('--paper-light', '#faf8f2')
  const blue = read('--blue', '#2337ff')
  const sans = read('--sans', 'sans-serif')
  const mono = read('--mono', 'monospace')
  const statusColors: Record<Status, string> = {
    done: ink,
    review: read('--gold', '#a8780a'),
    doing: blue,
    todo: read('--rule-strong', '#b9b09b'),
  }

  const positions = Array.from({ length: TOTAL_CARDS }, (_, index) => cardPosition(index))
  const glow = new Float32Array(TOTAL_CARDS)
  const cards = new Map<number, { card: BoardCard; lines: string[] }>()
  const cardFor = (index: number) => {
    const known = cards.get(index)
    if (known) return known
    const card = cardAt(index)
    const made = { card, lines: titleLines(card.title) }
    cards.set(index, made)
    return made
  }

  let width = 0
  let height = 0
  let ratio = 1
  let light: Light = { x: 0, y: 0, width: 0, height: 0 }
  let maxX = 0
  let maxY = 0
  let placed = false
  let playing = false
  let tour: ((seconds: number) => Point) | null = null
  let tourSeconds = 0
  let distance = reducedMotion ? 0 : 1
  let targetDistance = distance
  let flooding = false
  let floodRadius = 0
  let drawn = -1
  let frameHandle = 0
  let previous = 0
  let camera: Camera = cameraAt(distance, light, {
    width: 1,
    height: 1,
    boardWidth: BOARD_WIDTH,
    boardHeight: BOARD_HEIGHT,
  })

  function moveLight(x: number, y: number) {
    light = { ...light, x: clamp(x, 0, maxX), y: clamp(y, 0, maxY) }
  }

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    light = { ...light, ...lightSize(width) }
    maxX = BOARD_WIDTH - light.width
    maxY = BOARD_HEIGHT - light.height
    if (!placed && width > 0) {
      moveLight(maxX * 0.36, maxY * 0.4)
      placed = true
    } else {
      moveLight(light.x, light.y)
    }
    tour = null
  }

  function cornersOf(x: number, y: number, w: number, h: number, lift: number): Projected[] | null {
    const corners = [
      project(camera, x, y, lift),
      project(camera, x + w, y, lift),
      project(camera, x + w, y + h, lift),
      project(camera, x, y + h, lift),
    ]
    if (corners.some((corner) => corner === null)) return null
    const known = corners as Projected[]
    const outside =
      known.every((corner) => corner.x < 0) ||
      known.every((corner) => corner.x > width) ||
      known.every((corner) => corner.y < 0) ||
      known.every((corner) => corner.y > height)
    return outside ? null : known
  }

  function trace(corners: Projected[]) {
    context.beginPath()
    context.moveTo(corners[0].x, corners[0].y)
    for (const corner of corners.slice(1)) context.lineTo(corner.x, corner.y)
    context.closePath()
  }

  function drawCard(index: number, amount: number) {
    const { x, y } = positions[index]
    const corners = cornersOf(x, y, CARD_WIDTH, CARD_HEIGHT, LIFT * amount)
    if (!corners) return

    const shadow = cornersOf(x + 10 * amount, y + 12 * amount, CARD_WIDTH, CARD_HEIGHT, 0)
    if (shadow) {
      trace(shadow)
      context.globalAlpha = 0.13 * amount
      context.fillStyle = ink
      context.fill()
    }

    const { card, lines } = cardFor(index)
    const [topLeft, topRight, , bottomLeft] = corners
    context.save()
    // A card is small enough that a slanted rectangle passes for perspective.
    context.transform(
      (topRight.x - topLeft.x) / CARD_WIDTH,
      (topRight.y - topLeft.y) / CARD_WIDTH,
      (bottomLeft.x - topLeft.x) / CARD_HEIGHT,
      (bottomLeft.y - topLeft.y) / CARD_HEIGHT,
      topLeft.x,
      topLeft.y,
    )
    context.globalAlpha = amount
    context.fillStyle = paper
    context.strokeStyle = ink
    context.lineWidth = 1.4
    context.beginPath()
    context.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
    context.fill()
    context.stroke()
    context.fillStyle = statusColors[card.status]
    context.beginPath()
    context.roundRect(10, 12, 5, CARD_HEIGHT - 24, 2.5)
    context.fill()

    if (topLeft.scale > READABLE_SCALE) {
      context.textBaseline = 'alphabetic'
      context.fillStyle = faint
      context.font = `500 10.5px ${mono}`
      context.fillText(card.key, 25, 24)
      context.fillStyle = ink
      context.font = `500 14px ${sans}`
      for (const [line, text] of lines.entries()) context.fillText(text, 25, 44 + line * 17)
      context.fillStyle = statusColors[card.status]
      context.beginPath()
      context.arc(CARD_WIDTH - 21, 20, 8, 0, Math.PI * 2)
      context.fill()
    } else {
      // Too far away to read, so the words become strokes.
      context.fillStyle = ink
      context.fillRect(26, 24, CARD_WIDTH - 60, 12)
      context.fillRect(26, 48, CARD_WIDTH - 90, 12)
    }
    context.restore()
  }

  function drawLight() {
    const { x, y } = light
    const margin = 12
    const corners = cornersOf(
      x - margin,
      y - margin,
      light.width + margin * 2,
      light.height + margin * 2,
      LIFT,
    )
    if (!corners) return
    trace(corners)
    context.globalAlpha = 1
    context.strokeStyle = blue
    context.lineWidth = 2.5
    context.lineJoin = 'round'
    context.stroke()
    const tagWidth = 84
    const tagX = corners[0].x - 1
    const tagY = corners[0].y - 22
    context.fillStyle = blue
    context.fillRect(tagX, tagY, tagWidth, 22)
    context.fillStyle = paper
    context.font = `500 11.5px ${mono}`
    context.textBaseline = 'alphabetic'
    context.fillText('on screen', tagX + 10, tagY + 15)
  }

  function draw(now: number) {
    frameHandle = requestAnimationFrame(draw)
    if (!placed) return
    const elapsed = previous === 0 ? 1 / 60 : Math.min(0.05, (now - previous) / 1000)
    previous = now
    const frames = elapsed * 60

    if (playing) {
      if (!tour) {
        tour = createTour(light, { x: maxX, y: maxY })
        tourSeconds = 0
      }
      tourSeconds += elapsed
      const next = tour(tourSeconds)
      moveLight(next.x, next.y)
    }

    distance = reducedMotion
      ? targetDistance
      : distance + (targetDistance - distance) * (1 - (1 - CAMERA_PACE) ** frames)
    camera = cameraAt(
      distance,
      { x: light.x + light.width / 2, y: light.y + light.height / 2 },
      { width, height, boardWidth: BOARD_WIDTH, boardHeight: BOARD_HEIGHT },
    )

    const spread = reducedMotion ? FLOOD_REACH : FLOOD_PER_SECOND * elapsed
    floodRadius = clamp(floodRadius + (flooding ? spread : -spread), 0, FLOOD_REACH)

    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)

    const lightX = light.x + light.width / 2
    const lightY = light.y + light.height / 2
    let count = 0
    context.strokeStyle = faint
    for (let index = 0; index < TOTAL_CARDS; index++) {
      const { x, y } = positions[index]
      const flooded =
        floodRadius > 0 &&
        Math.hypot(x + CARD_WIDTH / 2 - lightX, y + CARD_HEIGHT / 2 - lightY) <= floodRadius
      const target = flooded || isLit(index, light) ? 1 : 0
      count += target
      const pace = target === 1 ? RISE : FALL
      glow[index] += reducedMotion
        ? target - glow[index]
        : (target - glow[index]) * (1 - (1 - pace) ** frames)
      if (glow[index] > 0.97) continue

      const corners = cornersOf(x, y, CARD_WIDTH, CARD_HEIGHT, 0)
      if (!corners) continue
      trace(corners)
      context.globalAlpha = clamp(corners[0].scale * 1.1, 0.34, 0.8)
      context.lineWidth = clamp(corners[0].scale * 1.6, 0.6, 1.3)
      context.stroke()
    }
    // Far rows first, so a raised card covers the ones behind it.
    for (let index = 0; index < TOTAL_CARDS; index++) {
      if (glow[index] > 0.02) drawCard(index, glow[index])
    }
    drawLight()
    context.globalAlpha = 1

    if (count !== drawn) {
      drawn = count
      onCount(count)
    }
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    setPlaying(next) {
      playing = next
      tour = null
    },
    setFar(far) {
      targetDistance = far ? 1 : 0
    },
    setFlood(next) {
      flooding = next
    },
    setActive(active) {
      cancelAnimationFrame(frameHandle)
      previous = 0
      if (active) frameHandle = requestAnimationFrame(draw)
    },
    drag(dx, dy) {
      // Up close the board follows the hand. From far away the light does.
      const direction = targetDistance === 1 ? 1 : -1
      moveLight(
        light.x + (direction * dx) / camera.zoom,
        light.y + (direction * dy) / (camera.zoom * Math.cos(camera.tilt)),
      )
    },
    nudge(dx, dy) {
      moveLight(light.x + dx, light.y + dy)
    },
    stop() {
      cancelAnimationFrame(frameHandle)
      observer.disconnect()
    },
  }
}
