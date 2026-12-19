// The awards as medals: one coin per result, in the color of its metal, with
// the short name of the contest cut into its face.
import { type AwardRank, awards } from '../data/content.ts'
import { type DotOut, type Formation, type Stage, smooth, TAU, TONE, type Tone } from './dots.ts'
import {
  CAPITAL,
  type Line,
  letteringReady,
  type Metal,
  paintGlint,
  paintGround,
  RIM_BAND,
  strikeRelief,
} from './relief.ts'

// The two headline results hang large above the other three.
const SLOTS = [
  { x: -0.39, y: -0.3, radius: 0.3 },
  { x: 0.39, y: -0.3, radius: 0.3 },
  { x: -0.66, y: 0.575, radius: 0.215 },
  { x: 0, y: 0.575, radius: 0.215 },
  { x: 0.66, y: 0.575, radius: 0.215 },
]

// A second prize is silver. The consolation prize is no bronze medal, so it has
// a color of its own: pink.
const BEAD_TONES: Record<AwardRank, Tone> = {
  gold: TONE.medalGold,
  second: TONE.medalSilver,
  consolation: TONE.medalPink,
}
const METALS: Record<AwardRank, Metal> = {
  gold: { shade: '#7a4300', base: '#d39200', shine: '#ffdb70', glare: '#fffbe6' },
  second: { shade: '#3f4650', base: '#939aa4', shine: '#e6e9ed', glare: '#ffffff' },
  consolation: { shade: '#7d1f4a', base: '#d95f8e', shine: '#ffc6da', glare: '#fff1f6' },
}

// Everything below is measured in medal radii, from the center of the coin.
const HANG = 1.95
const BEADS = 0.95
const FIELD = 0.86
const RIBBON_SHARE = 0.085
const BEAD_SHARE = 0.2
const RIBBON_ROWS = 2
const LINE_GAP = 0.21
const NAME_WIDTH = 1.62
// The average letter of the names, in Fraunces.
const LETTER_WIDTH = 0.6
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

// A streak of light crosses the coins one after another.
const GLINT_DELAY = 3
const GLINT_STAGGER = 0.35
const GLINT_EVERY = 5.5
const GLINT_SECONDS = 1.3

// The dots gather first. Then the metal shows, and the name is struck into it.
const GROUND_DELAY = 1
const STRIKE_DELAY = 1.5
const STRIKE_STAGGER = 0.14
const PAINT_SECONDS = 0.7

// Half the width and height of the name.
type Plate = { halfWidth: number; halfHeight: number }
type Dot = {
  medal: number
  // From the center of the coin, in stage units.
  dx: number
  dy: number
  size: number
  tone: Tone
}

// Every line as large as the coin allows, stacked around its center.
export function linesOf(name: readonly string[]): Line[] {
  const largest = name.length > 1 ? 0.5 : 0.62
  const sizes = name.map((text) => Math.min(largest, NAME_WIDTH / (text.length * LETTER_WIDTH)))
  const tall = sizes.reduce((sum, size) => sum + size * CAPITAL, 0)
  let top = -(tall + LINE_GAP * (name.length - 1)) / 2
  return name.map((text, index) => {
    const height = sizes[index] * CAPITAL
    const y = top + height / 2
    top += height + LINE_GAP
    return { text, size: sizes[index], y }
  })
}

function plateFor(lines: Line[]): Plate {
  return {
    halfWidth: Math.max(...lines.map(({ text, size }) => text.length * LETTER_WIDTH * size)) / 2,
    halfHeight: Math.max(...lines.map(({ y, size }) => Math.abs(y) + (size * CAPITAL) / 2)),
  }
}

// An even spiral over the field, which thins out toward the name.
function fillField(count: number, plate: Plate): [x: number, y: number, size: number][] {
  const spiral = (total: number) => {
    const found: [number, number, number][] = []
    for (let step = 0; step < total; step++) {
      const reach = FIELD * Math.sqrt((step + 0.5) / total)
      const x = reach * Math.cos(step * GOLDEN_ANGLE)
      const y = reach * Math.sin(step * GOLDEN_ANGLE)
      const away = Math.hypot(
        Math.max(0, Math.abs(x) - plate.halfWidth),
        Math.max(0, Math.abs(y) - plate.halfHeight),
      )
      if (away > 0.05) found.push([x, y, 0.6 + 1.3 * Math.min(1, (away - 0.05) / 0.3)])
    }
    return found
  }
  let total = count
  let dots = spiral(total)
  while (dots.length < count) {
    total += count - dots.length
    dots = spiral(total)
  }
  return dots.slice(0, count)
}

function buildMedal(medal: number, count: number): Dot[] {
  const { radius } = SLOTS[medal]
  const { rank, shortName } = awards[medal]
  const tone = BEAD_TONES[rank]
  const dots: Dot[] = []
  const add = (x: number, y: number, size: number, color: Tone) =>
    dots.push({ medal, dx: x * radius, dy: y * radius, size, tone: color })

  const ribbon = Math.round(count * RIBBON_SHARE)
  const beads = Math.round(count * BEAD_SHARE)
  for (let step = 0; step < ribbon; step++) {
    const side = step % 2 === 0 ? -1 : 1
    const place = Math.floor(step / 2)
    const row = (place % RIBBON_ROWS) - (RIBBON_ROWS - 1) / 2
    const steps = Math.max(1, Math.ceil(ribbon / 2 / RIBBON_ROWS) - 1)
    const along = Math.floor(place / RIBBON_ROWS) / steps
    add(
      side * (0.62 - 0.46 * along) + row * 0.13,
      -HANG + (HANG - RIM_BAND[1] - 0.04) * along,
      2.3,
      TONE.blue,
    )
  }
  for (let step = 0; step < beads; step++) {
    const angle = (step / beads) * TAU
    add(BEADS * Math.cos(angle), BEADS * Math.sin(angle), 1.6, tone)
  }
  for (const [x, y, size] of fillField(count - ribbon - beads, plateFor(linesOf(shortName)))) {
    add(x, y, size, tone)
  }
  return dots
}

function swingAt(medal: number, time: number): number {
  return 0.06 * Math.sin(time * 1.2 + medal * 1.3)
}

// The metal of one coin, drawn around its center with the name struck into it.
function createCoin(medal: number) {
  const { radius } = SLOTS[medal]
  const { rank, shortName } = awards[medal]
  const metal = METALS[rank]
  let relief: HTMLCanvasElement | undefined
  let reliefRadius = 0

  return ({ context, unit, ratio, time, since, visible }: Stage) => {
    const size = radius * unit
    const swing = swingAt(medal, time)
    const pivotY = (SLOTS[medal].y - HANG * radius) * unit
    context.save()
    context.translate(SLOTS[medal].x * unit, pivotY)
    context.rotate(swing)
    context.translate(0, HANG * size)
    context.globalAlpha = visible * smooth((since - GROUND_DELAY) / PAINT_SECONDS)
    paintGround(context, size, metal, swing * 6)

    const struck = smooth((since - STRIKE_DELAY - medal * STRIKE_STAGGER) / PAINT_SECONDS)
    const pixels = Math.round(size * ratio)
    if (struck > 0 && pixels > 0 && (relief || letteringReady())) {
      if (!relief || reliefRadius !== pixels) {
        relief = strikeRelief(pixels, linesOf(shortName), metal)
        reliefRadius = pixels
      }
      const side = (relief.width * size) / pixels
      context.globalAlpha = visible * struck
      context.drawImage(relief, -side / 2, -side / 2, side, side)
    }
    const lit = since - GLINT_DELAY - medal * GLINT_STAGGER
    if (Number.isFinite(lit) && lit > 0) {
      context.globalAlpha = visible
      paintGlint(context, size, metal, (lit % GLINT_EVERY) / GLINT_SECONDS)
    }
    context.restore()
  }
}

export function createMedals(count: number): Formation {
  const medals = SLOTS.slice(0, awards.length)
  // Dots by area, so every coin is equally dense.
  const areas = medals.map(({ radius }) => radius * radius)
  const whole = areas.reduce((sum, area) => sum + area, 0)
  let spent = 0
  let covered = 0
  const dots = areas.flatMap((area, medal) => {
    covered += area
    const until = Math.round((count * covered) / whole)
    const share = until - spent
    spent = until
    return buildMedal(medal, share)
  })

  const coins = medals.map((_, medal) => createCoin(medal))

  return {
    labels: medals.map(({ x, y, radius }, medal) => ({
      x,
      y: y + radius * RIM_BAND[1] + 0.07,
      text: awards[medal].year,
    })),
    paint(stage) {
      for (const coin of coins) coin(stage)
    },
    place(index: number, time: number, out: DotOut) {
      const { medal, dx, dy, size, tone } = dots[index]
      const { x, y, radius } = SLOTS[medal]
      // Each medal swings a little from the top of its ribbon.
      const swing = swingAt(medal, time)
      const pivotY = -HANG * radius
      const arm = dy - pivotY
      out.x = x + dx * Math.cos(swing) - arm * Math.sin(swing)
      out.y = y + pivotY + dx * Math.sin(swing) + arm * Math.cos(swing)
      out.size = size
      out.alpha = 1
      out.tone = tone
    },
  }
}
