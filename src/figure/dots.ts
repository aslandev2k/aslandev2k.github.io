// What a figure is made of. Coordinates are stage units: x and y run from
// -1 to 1, y grows downward.

export const TONE = { ink: 0, blue: 1, red: 2, gold: 3 } as const
export type Tone = (typeof TONE)[keyof typeof TONE]

export type DotOut = { x: number; y: number; size: number; alpha: number; tone: Tone }
export type Label = {
  x: number
  y: number
  text: string
  // For a label that moves, or that is not on stage all the time.
  xAt?: (time: number) => number
  alphaAt?: (time: number) => number
}
export type Formation = {
  place: (index: number, time: number, out: DotOut) => void
  labels: Label[]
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
