// The figure of Speedrun English: one run of the game. A word card races into
// the wind. Each word typed adds one to the combo and the wind picks up, until
// the combo passes the personal best and everything turns gold.
import { createRandom, type DotOut, type Formation, smooth, TONE, type Tone } from './dots.ts'
import { CAP_HEIGHT, fillGlyph, glyphInk, glyphWidth } from './glyphs.ts'

// What the run types. The last word is the one that beats the record.
const WORDS = ['TYPE', 'EACH', 'WORD', 'FAST', 'BEAT', 'YOUR', 'BEST']
const LETTERS = 4

// ---------------------------------------------------------------------------
// The timing of a run, in seconds. The player gets faster with every word.
// ---------------------------------------------------------------------------

const SWAP = 0.26
const FIRST_KEY = 0.1
const SLOW_KEY = 0.24
const FAST_KEY = 0.1
const REST = 0.24
const FINALE = 2.8

type Beat = { start: number; keys: number[]; done: number }

const beats: Beat[] = []
let cursor = 0
WORDS.forEach((_, index) => {
  const key = SLOW_KEY + (FAST_KEY - SLOW_KEY) * (index / (WORDS.length - 1))
  const keys = Array.from({ length: LETTERS }, (_, letter) => {
    return cursor + SWAP + FIRST_KEY + letter * key
  })
  const done = keys[LETTERS - 1]
  beats.push({ start: cursor, keys, done })
  cursor = done + REST
})
const recordAt = beats[beats.length - 1].done
const RUN = recordAt + FINALE
// With reduced motion only time 0 is drawn, so time 0 is the record.
const STILL = recordAt + 1

// Wind speed from 0 to 1: a step up with each word, then calm for a new run.
function windAt(phase: number): number {
  let level = 0
  for (const beat of beats) level += smooth((phase - beat.done) / 0.5) / beats.length
  return level * (1 - smooth((phase - (RUN - 1.1)) / 1.1))
}

const SAMPLES_PER_SECOND = 60
const CALM_SPEED = 0.5
const FULL_SPEED = 2.3
// How far the wind has blown since the run began, summed once.
const blown: number[] = [0]
for (let step = 0; step < Math.ceil(RUN * SAMPLES_PER_SECOND); step++) {
  const speed = CALM_SPEED + (FULL_SPEED - CALM_SPEED) * windAt(step / SAMPLES_PER_SECOND)
  blown.push(blown[step] + speed / SAMPLES_PER_SECOND)
}

function travelAt(phase: number): number {
  const at = phase * SAMPLES_PER_SECOND
  const step = Math.min(blown.length - 2, Math.floor(at))
  return blown[step] + (blown[step + 1] - blown[step]) * (at - step)
}
const travelPerRun = travelAt(RUN)

// ---------------------------------------------------------------------------
// The card, in its own frame: the origin is its center.
// ---------------------------------------------------------------------------

const CARD_X = 0.09
const CARD_Y = 0
const HALF_WIDTH = 0.53
const HALF_HEIGHT = 0.6
const CORNER = 0.09
const LEAN = -0.07
const WORD_SCALE = 0.225 / CAP_HEIGHT
const WORD_BASE = -0.14
const COMBO_SCALE = 0.4 / CAP_HEIGHT
const COMBO_BASE = 0.42
const TIMES_SCALE = 0.26 / CAP_HEIGHT
const TIMES_GAP = 0.035

// A spot on the edge of the card, walking clockwise from the top left corner.
function cardEdge(turn: number): [x: number, y: number] {
  const flatX = 2 * (HALF_WIDTH - CORNER)
  const flatY = 2 * (HALF_HEIGHT - CORNER)
  const arc = (Math.PI / 2) * CORNER
  let walk = turn * 2 * (flatX + flatY + 2 * arc)
  for (let side = 0; side < 4; side++) {
    const flat = side % 2 === 0 ? flatX : flatY
    const halfAlong = flat / 2
    const halfOut = (side % 2 === 0 ? HALF_HEIGHT : HALF_WIDTH) - CORNER
    let along = walk - halfAlong
    let outward = halfOut + CORNER
    if (walk > flat + arc) {
      walk -= flat + arc
      continue
    }
    if (walk > flat) {
      const angle = (walk - flat) / CORNER
      along = halfAlong + CORNER * Math.sin(angle)
      outward = halfOut + CORNER * Math.cos(angle)
    }
    if (side === 0) return [along, -outward]
    if (side === 1) return [outward, along]
    if (side === 2) return [-along, outward]
    return [-outward, -along]
  }
  return [CORNER - HALF_WIDTH, -HALF_HEIGHT]
}

// `slot` is the letter of the line a dot belongs to.
type Spots = { x: Float32Array; y: Float32Array; slot: Uint8Array }
type Char = { char: string; scale: number; gap: number }

// One centered line of text in exactly `count` dots, spread evenly over it.
function layLine(chars: Char[], count: number, baseline: number): Spots {
  const spots = {
    x: new Float32Array(count),
    y: new Float32Array(count),
    slot: new Uint8Array(count),
  }
  const ink = chars.map(({ char, scale }) => glyphInk(char) * scale * scale)
  const allInk = ink.reduce((sum, value) => sum + value, 0)
  const width = chars.reduce((sum, { char, scale, gap }) => sum + glyphWidth(char) * scale + gap, 0)
  let left = -width / 2
  let index = 0
  let inkSoFar = 0
  chars.forEach(({ char, scale, gap }, slot) => {
    inkSoFar += ink[slot]
    for (const [x, y] of fillGlyph(char, Math.round((count * inkSoFar) / allInk) - index)) {
      spots.x[index] = left + x * scale
      spots.y[index] = baseline - y * scale
      spots.slot[index] = slot
      index += 1
    }
    left += glyphWidth(char) * scale + gap
  })
  return spots
}

function layWord(word: string, count: number): Spots {
  const chars = [...word].map((char) => ({ char, scale: WORD_SCALE, gap: 0 }))
  return layLine(chars, count, WORD_BASE)
}

// The "×" is smaller than the number it stands in front of.
function layCombo(value: number, count: number): Spots {
  const times = { char: '×', scale: TIMES_SCALE, gap: TIMES_GAP }
  return layLine([times, { char: String(value), scale: COMBO_SCALE, gap: 0 }], count, COMBO_BASE)
}

// ---------------------------------------------------------------------------
// The wind: streaks that part around the card, and the wake it leaves behind.
// ---------------------------------------------------------------------------

const STREAK_DOTS = 16
// A streak covers more ground than the stage shows. The hidden part gives each
// dot time to fade out before it starts again on the right.
const WIND_PATH = 2.8
const WAKE_PATH = 1.3

// Where a lane runs at `x`: straight ahead of the card, squeezed past it after.
function laneAt(lane: number, x: number): number {
  const ahead = smooth((1.02 - x) / 0.34)
  const edge = HALF_HEIGHT + 0.09
  const squeezed = Math.sign(lane) * (edge + (Math.abs(lane) / 0.95) * (0.95 - edge))
  return lane + (squeezed - lane) * ahead
}

export function createRun(count: number): Formation {
  const share = (part: number) => Math.floor(count * part)
  const wordDots = share(0.29)
  const comboDots = share(0.115)
  const edgeDots = share(0.085)
  const echoDots = share(0.04)
  const pulseDots = share(0.05)
  const wakeDots = share(0.15)

  const comboEnd = wordDots + comboDots
  const edgeEnd = comboEnd + edgeDots
  const echoEnd = edgeEnd + echoDots
  const pulseEnd = echoEnd + pulseDots
  const wakeEnd = pulseEnd + wakeDots

  const words = WORDS.map((word) => layWord(word, wordDots))
  const combos = Array.from({ length: WORDS.length + 1 }, (_, value) => layCombo(value, comboDots))

  const random = createRandom(11)
  const grain = Float32Array.from({ length: count }, random)
  const streakCount = Math.ceil((count - pulseEnd) / STREAK_DOTS) + 1
  // Evenly spread, then shuffled a little, so the wind has no bald patches.
  const streaks = Array.from({ length: streakCount }, (_, index) => ({
    offset: (index * 0.618034 + random() * 0.05) % 1,
    lane: (((index * 0.7548777) % 1) * 2 - 1) * 0.95,
    pace: 0.8 + 0.45 * random(),
    weight: 0.55 + 0.45 * random(),
  }))

  // The beat on stage, worked out once per frame and shared by every dot.
  let frameTime = Number.NaN
  let phase = 0
  let run = 0
  let wind = 0
  let travel = 0
  let beat = 0
  let swap = 1
  let combo = 0
  let sinceWord = RUN
  let gold = false
  let cardX = 0
  let cardY = 0
  let cosLean = 1
  let sinLean = 0
  let slant = 0

  function readFrame(time: number) {
    frameTime = time
    const clock = time + STILL
    run = Math.floor(clock / RUN)
    phase = clock - run * RUN
    wind = windAt(phase)
    travel = travelAt(phase)
    beat = 0
    while (beat + 1 < beats.length && beats[beat + 1].start <= phase) beat += 1
    swap = smooth((phase - beats[beat].start) / SWAP)
    combo = phase >= beats[beat].done ? beat + 1 : beat
    const lastDone =
      phase >= beats[beat].done ? beats[beat].done : beat > 0 ? beats[beat - 1].done : -RUN
    sinceWord = phase - lastDone
    gold = phase >= recordAt

    // Each key nudges the card, each finished word throws it forward.
    let nudge = 0
    for (const key of beats[beat].keys) {
      if (phase >= key) nudge += 0.012 * Math.exp(-(phase - key) / 0.07)
    }
    const thrust = sinceWord * 14 * Math.exp(1 - sinceWord * 14)
    cardX = CARD_X + nudge + 0.05 * thrust + 0.03 * wind
    cardY = CARD_Y + 0.012 * Math.sin(time * 1.7) + 0.004 * wind * Math.sin(time * 23)
    const lean = LEAN - 0.03 * wind - 0.025 * thrust
    cosLean = Math.cos(lean)
    sinLean = Math.sin(lean)
    // It slants forward like italics, more with speed.
    slant = 0.06 + 0.15 * wind + 0.08 * thrust
  }

  function putOnCard(x: number, y: number, out: DotOut) {
    const slanted = x - y * slant
    out.x = cardX + slanted * cosLean - y * sinLean
    out.y = cardY + slanted * sinLean + y * cosLean
  }

  // Between two spots a dot smears back into the wind, like a fast shutter.
  function putBetween(from: Spots, to: Spots, at: number, progress: number, out: DotOut) {
    const smear = 0.22 * Math.sin(Math.PI * progress) * grain[at]
    const x = from.x[at] + (to.x[at] - from.x[at]) * progress - smear
    const y = from.y[at] + (to.y[at] - from.y[at]) * progress
    putOnCard(x, y, out)
  }

  function placeWord(index: number, out: DotOut, lit: Tone) {
    const previous = words[beat === 0 ? words.length - 1 : beat - 1]
    putBetween(previous, words[beat], index, swap, out)
    const key = beats[beat].keys[words[beat].slot[index]]
    if (phase < key) {
      // The finished word leaves in its own color, the next one arrives in gray.
      if (swap < 0.5) out.tone = beat === 0 ? TONE.gold : TONE.blue
      out.alpha = 0.26
      out.size = 0.95
      return
    }
    out.tone = lit
    out.alpha = 1
    out.size = 1.2 + 0.7 * Math.exp(-(phase - key) / 0.09)
  }

  function placeCombo(at: number, out: DotOut, lit: Tone) {
    const from = combos[combo === 0 ? combos.length - 1 : combo - 1]
    const since = combo === 0 ? phase : sinceWord
    putBetween(from, combos[combo], at, smooth(since / 0.2), out)
    out.tone = combo === 0 ? TONE.ink : lit
    out.alpha = combo === 0 ? 0.3 : 1
    out.size = 1.2 + (combo === 0 ? 0 : 0.6 * Math.exp(-since / 0.12))
  }

  // Outlines the card has just left behind, further back the faster it goes.
  function placeEcho(at: number, out: DotOut) {
    const layer = (at % 2) + 1
    // Only the trailing half of the outline: the rest would cross the card.
    const turn = 0.5 + (0.5 * (at + 0.5)) / Math.max(1, echoDots)
    const [x, y] = cardEdge(turn)
    putOnCard(x - layer * (0.025 + 0.06 * wind), y * (1 - 0.05 * layer), out)
    out.alpha = x < 0.1 ? (0.15 + 0.45 * wind) / layer : 0
    out.size = 1
  }

  // A shock wave off the card with every finished word, larger for the record.
  function placePulse(at: number, out: DotOut) {
    const [x, y] = cardEdge((at + 0.5) / Math.max(1, pulseDots))
    const life = sinceWord / (gold ? 0.9 : 0.42)
    const reach = 1 - (1 - Math.min(1, life)) ** 3
    const grow = life < 1 ? 1 + reach * (gold ? 0.28 : 0.14) : 1
    putOnCard(x * grow, y * grow, out)
    out.alpha = life < 1 ? 0.95 * (1 - life) : 0
    out.size = gold ? 1.5 : 1.15
  }

  function placeWind(at: number, inWake: boolean, lit: Tone, out: DotOut) {
    const number = Math.floor(at / STREAK_DOTS)
    const streak = streaks[number]
    const inStreak = at % STREAK_DOTS
    const path = inWake ? WAKE_PATH : WIND_PATH
    const start = inWake ? cardX - HALF_WIDTH + 0.02 : 1.1
    const gap = 0.009 + 0.013 * wind
    const distance = (run * travelPerRun + travel) * streak.pace + streak.offset * path
    const along = (((distance - inStreak * gap) % path) + path) % path
    const ahead = start - along
    const lane = inWake ? streak.lane * (HALF_HEIGHT - 0.04) : laneAt(streak.lane, ahead)
    // The wake leaves from the slanted back of the card.
    const x = inWake ? ahead - lane * slant : ahead
    const taper = 0.2 + 0.8 * Math.sin((Math.PI * (inStreak + 0.5)) / STREAK_DOTS)
    const reveal = smooth(inWake ? along / 0.05 : (0.98 - x) / 0.2) * smooth((x + 1) / 0.35)
    out.x = x
    out.y = cardY + lane
    out.alpha = reveal * taper * streak.weight * (0.5 + 0.5 * wind)
    out.size = (inWake ? 1.15 : 0.95) + 0.4 * wind * taper
    // The color of the combo spreads through the wind as it grows.
    if (inWake || (number % 10) / 10 < wind * 0.7) out.tone = lit
  }

  return {
    labels: [],
    place(index, time, out) {
      if (time !== frameTime) readFrame(time)
      const lit = gold ? TONE.gold : TONE.blue
      out.tone = TONE.ink
      if (index < wordDots) {
        placeWord(index, out, lit)
      } else if (index < comboEnd) {
        placeCombo(index - wordDots, out, lit)
      } else if (index < edgeEnd) {
        const [x, y] = cardEdge((index - comboEnd + 0.5) / edgeDots)
        putOnCard(x, y, out)
        out.tone = gold ? TONE.gold : TONE.ink
        out.alpha = 1
        out.size = 1.3
      } else if (index < echoEnd) {
        placeEcho(index - edgeEnd, out)
        out.tone = lit
      } else if (index < pulseEnd) {
        placePulse(index - echoEnd, out)
        out.tone = lit
      } else {
        placeWind(index - pulseEnd, index < wakeEnd, lit, out)
      }
    },
  }
}
