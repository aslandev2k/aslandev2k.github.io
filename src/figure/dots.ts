// What a figure is made of. Coordinates are stage units: x and y run from
// -1 to 1, y grows downward.

export const TONE = {
  ink: 0,
  blue: 1,
  red: 2,
  gold: 3,
  // The beads on the medals, a lighter shade of each metal.
  medalGold: 4,
  medalSilver: 5,
  medalPink: 6,
} as const
export type Tone = (typeof TONE)[keyof typeof TONE]

export type DotOut = { x: number; y: number; size: number; alpha: number; tone: Tone }
export type Label = {
  x: number
  y: number
  text: string
  // Which end of the text sits at `x`. Centered if not given.
  align?: 'left' | 'right'
  tone?: Tone
  // For a label that moves, or that is not on stage all the time.
  xAt?: (time: number) => number
  alphaAt?: (time: number) => number
}
// What a figure needs to draw more than dots. The origin of `context` is the
// center of the stage, and one stage unit is `unit` long.
export type Stage = {
  context: CanvasRenderingContext2D
  unit: number
  // Device pixels in one unit of the canvas.
  ratio: number
  time: number
  // Seconds since the figure took the stage.
  since: number
  // How much of it may show, from 0 to 1.
  visible: number
}
export type Formation = {
  place: (index: number, time: number, out: DotOut) => void
  labels: Label[]
  // Drawn beneath the dots.
  paint?: (stage: Stage) => void
  // Tells a story in order, so its time counts from when it takes the stage.
  startsOver?: boolean
  // The moment shown to a visitor who prefers reduced motion. 0 if not given.
  stillAt?: number
}

export const TAU = Math.PI * 2

export function smooth(value: number): number {
  const clamped = Math.min(1, Math.max(0, value))
  return clamped * clamped * (3 - 2 * clamped)
}

export function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
