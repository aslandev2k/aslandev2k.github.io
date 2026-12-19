// Struck metal: a raised rim and raised lettering, lit from the upper left.
// Everything is drawn around the center of a coin with a radius of `radius`.

import { TAU } from './dots.ts'

export type Metal = { shade: string; base: string; shine: string; glare: string }
// `y` is the middle of the capitals, from the center down. It and the size
// are in coin radii.
export type Line = { text: string; y: number; size: number }

type Rgb = [red: number, green: number, blue: number]

// Where the raised rim runs, in coin radii. The second number is the coin's edge.
export const RIM_BAND = [1.03, 1.14] as const
const LETTERING = '600 100px "Fraunces"'
// How tall Fraunces draws a capital, as a share of the type size.
export const CAPITAL = 0.7
const DIAGONAL = Math.SQRT1_2

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

// Three passes of a box average come close to a soft round brush.
function blur(source: Float32Array, side: number, reach: number): Float32Array {
  let from = source
  for (let pass = 0; pass < 6; pass++) {
    const to = new Float32Array(from.length)
    const step = pass % 2 === 0 ? 1 : side
    const across = pass % 2 === 0 ? side : 1
    for (let lane = 0; lane < side; lane++) {
      const start = lane * across
      let sum = 0
      for (let at = -reach; at < side; at++) {
        if (at + reach < side) sum += from[start + (at + reach) * step]
        if (at - reach - 1 >= 0) sum -= from[start + (at - reach - 1) * step]
        if (at >= 0) to[start + at * step] = sum / (2 * reach + 1)
      }
    }
    from = to
  }
  return from
}

// True once the lettering can be drawn. Until then it asks the browser for it.
export function letteringReady(): boolean {
  if (document.fonts.check(LETTERING)) return true
  document.fonts.load(LETTERING).catch(() => {})
  return false
}

// Lights a relief from the upper left. `raised` says how much of each pixel
// stands above the ground, from 0 to 1. The answer is light and shadow only, on
// a clear ground, so it can lie over any metal.
export function lightRelief(
  raised: Float32Array,
  side: number,
  edge: number,
  metal: Metal,
): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(side * side * 4)
  const height = blur(raised, side, edge)
  const shadow = blur(raised, side, edge * 2)
  const drop = Math.round(edge * 2.2)
  const shade = toRgb(metal.shade)
  const shine = toRgb(metal.shine)
  const glare = toRgb(metal.glare)

  for (let y = 1; y < side - 1; y++) {
    for (let x = 1; x < side - 1; x++) {
      const index = y * side + x
      // How steeply the metal climbs along the light.
      const slope =
        height[index + 1] - height[index - 1] + height[index + side] - height[index - side]
      const climb = slope * DIAGONAL * edge * 1.5
      const cast = x >= drop && y >= drop ? shadow[index - drop * side - drop] : 0
      const top = 0.78 + 0.25 * (1 - (2 * y) / side)
      const on = raised[index]
      const light = on * (top + climb) + (1 - on) * (Math.min(0, climb) * 0.5 - cast)
      const mix = Math.min(1, Math.max(0, light - 0.35) * 1.3)
      for (let channel = 0; channel < 3; channel++) {
        pixels[index * 4 + channel] =
          light < 0 ? shade[channel] : shine[channel] + (glare[channel] - shine[channel]) * mix
      }
      pixels[index * 4 + 3] = Math.abs(light) * 255
    }
  }
  return pixels
}

// The rim and the lettering of one coin.
export function strikeRelief(radius: number, lines: Line[], metal: Metal): HTMLCanvasElement {
  const half = Math.ceil(radius * (RIM_BAND[1] + 0.1))
  const side = half * 2
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return canvas

  context.translate(half, half)
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  for (const { text, y, size } of lines) {
    context.font = LETTERING.replace('100px', `${size * radius}px`)
    context.fillText(text, 0, (y + (size * CAPITAL) / 2) * radius)
  }
  context.lineWidth = (RIM_BAND[1] - RIM_BAND[0]) * radius
  context.beginPath()
  context.arc(0, 0, ((RIM_BAND[0] + RIM_BAND[1]) / 2) * radius, 0, TAU)
  context.stroke()

  const { data } = context.getImageData(0, 0, side, side)
  const raised = new Float32Array(side * side)
  for (let index = 0; index < raised.length; index++) raised[index] = data[index * 4 + 3] / 255
  const edge = Math.max(1, Math.round(radius * 0.011))
  context.putImageData(new ImageData(lightRelief(raised, side, edge, metal), side, side), 0, 0)
  return canvas
}

// The polished ground. Its sheen turns with `turn`, as on a coin held to a lamp.
export function paintGround(
  context: CanvasRenderingContext2D,
  radius: number,
  metal: Metal,
  turn: number,
) {
  const sheen = context.createConicGradient(turn - Math.PI * 0.75, 0, 0)
  for (const [stop, color] of [
    [0, metal.shine],
    [0.14, metal.base],
    [0.36, metal.shade],
    [0.5, metal.base],
    [0.64, metal.shade],
    [0.86, metal.base],
    [1, metal.shine],
  ] as const) {
    sheen.addColorStop(stop, color)
  }
  context.beginPath()
  context.arc(0, 0, radius * RIM_BAND[1], 0, TAU)
  context.fillStyle = metal.base
  context.fill()
  const whole = context.globalAlpha
  context.globalAlpha = whole * 0.5
  context.fillStyle = sheen
  context.fill()
  // The rays of the sheen must not pinch together in the middle.
  const calm = context.createRadialGradient(0, 0, 0, 0, 0, radius * 0.5)
  calm.addColorStop(0, metal.base)
  calm.addColorStop(1, `${metal.base}00`)
  context.globalAlpha = whole
  context.fillStyle = calm
  context.fill()
  context.globalAlpha = whole
}

// A streak of light on its way over the coin, from 0 at one edge to 1 at the other.
export function paintGlint(
  context: CanvasRenderingContext2D,
  radius: number,
  metal: Metal,
  progress: number,
) {
  if (progress <= 0 || progress >= 1) return
  const reach = radius * RIM_BAND[1]
  const width = radius * 0.35
  const front = (progress * 2 - 1) * (reach + width)
  const from = (front - width) * DIAGONAL
  const to = (front + width) * DIAGONAL
  const streak = context.createLinearGradient(from, from, to, to)
  streak.addColorStop(0, `${metal.glare}00`)
  streak.addColorStop(0.5, `${metal.glare}a6`)
  streak.addColorStop(1, `${metal.glare}00`)
  context.beginPath()
  context.arc(0, 0, reach, 0, TAU)
  context.fillStyle = streak
  context.fill()
}
