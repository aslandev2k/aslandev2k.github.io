// The path the light follows on its own: two slow sweeps of different lengths,
// so it wanders over the whole board without repeating itself soon.
const SECONDS_ACROSS = 46
const SECONDS_DOWN = 74
const EASE_IN_SECONDS = 2

export type Point = { x: number; y: number }

function phaseOf(value: number, max: number): number {
  if (max <= 0) return 0
  return Math.acos(1 - 2 * Math.min(1, Math.max(0, value / max)))
}

function sweep(seconds: number, period: number, phase: number, max: number): number {
  return ((1 - Math.cos((seconds / period) * Math.PI * 2 + phase)) / 2) * max
}

// Picks up the path exactly where the light is, so playing again never jumps.
export function createTour(from: Point, max: Point): (seconds: number) => Point {
  const phaseX = phaseOf(from.x, max.x)
  const phaseY = phaseOf(from.y, max.y)
  return (seconds) => {
    // Time itself starts slowly, which eases the light into motion.
    const eased =
      seconds < EASE_IN_SECONDS
        ? (seconds * seconds) / (2 * EASE_IN_SECONDS)
        : seconds - EASE_IN_SECONDS / 2
    return {
      x: sweep(eased, SECONDS_ACROSS, phaseX, max.x),
      y: sweep(eased, SECONDS_DOWN, phaseY, max.y),
    }
  }
}
