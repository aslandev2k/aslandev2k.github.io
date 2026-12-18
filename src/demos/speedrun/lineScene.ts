// Draws Hold the Line over the game's own art: a dusk sky, two bases and an
// airship that drops the meanings. A beam catches each one, and a line of light
// marks how high every round was caught.
import { lineSentence, lineSentenceMeaning, lineWords } from '../../data/speedrun.ts'
import {
  answer,
  type Crate,
  createLine,
  depthOf,
  type Line,
  type LineEvent,
  learnerTyping,
  reactionMs,
  step,
} from './line.ts'
import { type ArtName, loadArt } from './lineArt.ts'

const MAX_PIXEL_RATIO = 2
const LONGEST_FRAME_MS = 50
// The art is drawn for a scene of this size, standing on this ground line.
const ART_WIDTH = 1440
const ART_HEIGHT = 840
const ART_GROUND = 716
const CANNON = { x: 79, y: 486, length: 96 }
const SHIP = { width: 646, height: 312, rack: 397 }
const CRATE = { width: 242, height: 92 }
const CANOPY = { width: 182, height: 135, above: 131 }

const BEAM_MS = 240
const HIT_MS = 90
const BURST_MS = 1400
const WARNING_FROM = 0.7
const SPARKS = 26
const TWINKLES = 46
// Reduced motion shows one still moment, with crates in the air.
const STILL_MS = 10_400

const CYAN = '70, 225, 255'
const ICE = '191, 244, 255'
const EMBER = '255, 96, 56'
const GOLD = '255, 200, 70'
const VIOLET = '169, 139, 255'

export type LineReport = {
  visitor: boolean
  round: number
  typed: string
  reaction: number | null
  sentence: boolean
}

export type LineScene = {
  setActive: (active: boolean) => void
  setPlaying: (playing: boolean) => void
  restart: (visitor: boolean) => void
  answer: (text: string) => boolean
  stop: () => void
}

type SceneOptions = {
  reducedMotion: boolean
  onReport: (report: LineReport) => void
  onCatch: (word: string) => void
}

type Place = { x: number; y: number }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const ease = (share: number) => 1 - (1 - clamp(share, 0, 1)) ** 3
const fade = (from: number, to: number, value: number) => clamp((value - from) / (to - from), 0, 1)
// The same scatter on every visit.
const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453
  return value - Math.floor(value)
}

export function startLineScene(
  canvas: HTMLCanvasElement,
  { reducedMotion, onReport, onCatch }: SceneOptions,
): LineScene | null {
  const maybeContext = canvas.getContext('2d')
  if (!maybeContext) return null
  const context: CanvasRenderingContext2D = maybeContext

  const styles = getComputedStyle(canvas)
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback
  const sans = read('--sans', 'sans-serif')
  const mono = read('--mono', 'monospace')
  const art = loadArt(() => draw())

  let width = 0
  let height = 0
  let ratio = 1
  // The size of the bases and the ship, and of the crates, which have to stay
  // readable on a phone.
  let unit = 1
  let crateUnit = 1
  let backdrop = { x: 0, y: 0, scale: 1 }
  let ground = 0
  let line: Line = createLine()
  let playing = false
  let frameHandle = 0
  let previous = 0
  let shipX = 0.42
  let shipTurn = 1
  let shipHeading = 1
  let aim = -0.9
  let shake = 0
  let reported = ''
  const lastCatch = new Map<number, Place>()

  const isSlim = () => width < 700
  const laneX = (lane: number) =>
    isSlim() ? width * (lane % 2 === 0 ? 0.27 : 0.73) : width * (0.285 + lane * 0.1435)
  const skyTop = () => (isSlim() ? 225 : 262) * unit
  const skyY = (depth: number) => skyTop() + (ground - 48 * crateUnit - skyTop()) * depth
  const placeOf = (crate: Crate, now: number): Place => ({
    x: laneX(crate.lane) + Math.sin(now / 950 + crate.key * 2) * 8 * crateUnit,
    y: skyY(depthOf(crate, now)),
  })
  // Bases stand at the edges, and step back a little on a phone.
  const leftX = (x: number) => x * unit - (isSlim() ? 62 : 0)
  const rightX = (x: number) => width - (ART_WIDTH - x) * unit + (isSlim() ? 62 : 0)
  const standY = (y: number) => ground - (ART_GROUND - y) * unit
  const cannon = (): Place => ({ x: leftX(CANNON.x), y: standY(CANNON.y) })

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    unit = clamp(Math.min(height / ART_HEIGHT, width / 1000), 0.5, 1.2)
    crateUnit = clamp(unit, 0.68, 1.15)
    const scale = Math.max(width / ART_WIDTH, height / ART_HEIGHT)
    backdrop = {
      scale,
      x: (width - ART_WIDTH * scale) * 0.28,
      y: (height - ART_HEIGHT * scale) * 0.72,
    }
    ground = backdrop.y + ART_GROUND * scale
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    if (!playing) draw()
  }

  function picture(name: ArtName, x: number, y: number, w: number, h: number) {
    const image = art.get(name)
    if (image) context.drawImage(image, x, y, w, h)
  }

  // A soft round light, added to what is already there.
  function light(x: number, y: number, radius: number, color: string, strength: number) {
    if (strength <= 0 || radius <= 0) return
    const glow = context.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, `rgba(${color}, ${strength})`)
    glow.addColorStop(0.35, `rgba(${color}, ${strength * 0.36})`)
    glow.addColorStop(1, `rgba(${color}, 0)`)
    context.globalCompositeOperation = 'lighter'
    context.fillStyle = glow
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    context.globalCompositeOperation = 'source-over'
  }

  function text(words: string, x: number, y: number, font: string, color: string) {
    context.font = font
    context.fillStyle = color
    context.fillText(words, x, y)
  }

  // Letters that shine: the color outside, almost white inside.
  function shining(words: string, x: number, y: number, size: number, color: string, blur = 1) {
    context.shadowColor = `rgba(${color}, 0.95)`
    context.shadowBlur = size * 0.42 * blur * ratio
    text(words, x, y, `700 ${size}px ${sans}`, '#f2f5ff')
    context.shadowBlur = 0
  }

  function drawSky() {
    const { x, y, scale } = backdrop
    picture('backdrop', x, y, ART_WIDTH * scale, ART_HEIGHT * scale)
    for (let star = 0; star < TWINKLES; star++) {
      const beat = Math.sin(line.now / (700 + scatter(star) * 1600) + star * 2)
      light(
        scatter(star + 11) * width,
        scatter(star + 91) * ground * 0.62,
        (3 + scatter(star + 51) * 7) * unit,
        ICE,
        0.1 + 0.5 * Math.max(0, beat),
      )
    }
    // The last light of the day breathes behind the hills.
    light(width / 2, ground, width * 0.46, EMBER, 0.13 + 0.04 * Math.sin(line.now / 2600))
  }

  function drawBases() {
    const caught = line.crates.find((crate) => crate.end === 'caught')
    const landed = line.crates.find((crate) => crate.end === 'landed')
    const shot = caught ? 1 - fade(0, 700, line.now - caught.endedAt) : 0
    const hurt = landed ? 1 - fade(0, 1300, line.now - landed.endedAt) : 0
    const breath = 0.5 + 0.5 * Math.sin(line.now / 1400)

    picture('player-base', leftX(-10), standY(446), 300 * unit, 283 * unit)
    picture('enemy-base', rightX(1134), standY(486), 320 * unit, 243 * unit)
    const gun = cannon()
    context.save()
    context.translate(gun.x, gun.y)
    context.rotate(aim)
    const kick = shot > 0.75 ? (shot - 0.75) * 40 * unit : 0
    picture('cannon-barrel', -7 * unit - kick, -18 * unit, 114 * unit, 38 * unit)
    context.restore()
    picture('cannon-hub', gun.x - 31 * unit, gun.y - 28 * unit, 62 * unit, 64 * unit)
    light(gun.x, gun.y, 90 * unit, CYAN, 0.16 + 0.5 * shot)
    light(rightX(1258), standY(556), 130 * unit, GOLD, 0.16 + 0.1 * breath + 0.6 * hurt)

    const domeWidth = 580 * unit
    const domeHeight = 542 * 0.56 * unit
    context.globalAlpha = 0.62 + 0.14 * breath + 0.24 * shot
    picture('player-dome', leftX(-150), standY(422), domeWidth, domeHeight)
    context.globalAlpha = 0.62 + 0.14 * (1 - breath) + 0.24 * hurt
    picture('enemy-dome', rightX(1004), standY(422), domeWidth, domeHeight)
    context.globalAlpha = 1
  }

  // One line of light for each round, at the height its words were caught.
  function drawRounds() {
    context.textAlign = 'left'
    for (const [round, catches] of line.catches.entries()) {
      if (catches.length === 0) continue
      const depth = catches.reduce((sum, each) => sum + each.depth, 0) / catches.length
      const ms = catches.reduce((sum, each) => sum + each.ms, 0) / catches.length
      const y = skyY(depth)
      const current = round === line.round
      const stroke = context.createLinearGradient(0, 0, width, 0)
      stroke.addColorStop(0, `rgba(${CYAN}, ${current ? 0.95 : 0.4})`)
      stroke.addColorStop(0.5, `rgba(${CYAN}, ${current ? 0.5 : 0.16})`)
      stroke.addColorStop(1, `rgba(${CYAN}, 0)`)
      context.fillStyle = stroke
      context.fillRect(0, y - 1, width, current ? 2 : 1)
      if (current) light(0, y, 150 * unit, CYAN, 0.3)
      context.globalAlpha = current ? 1 : 0.7
      const size = Math.max(12, 15 * unit)
      context.fillStyle = 'rgba(4, 6, 26, 0.72)'
      context.beginPath()
      context.roundRect(12, y - 14 - size * 1.4, size * 8.4, size * 1.4 + 8, 5)
      context.fill()
      text(`ROUND ${round + 1}`, 22, y - 10, `600 ${size * 0.8}px ${mono}`, `rgb(${CYAN})`)
      const after = 22 + size * 4.4
      text(`${(ms / 1000).toFixed(1)}s`, after, y - 10, `700 ${size * 1.25}px ${mono}`, '#f2f5ff')
      context.globalAlpha = 1
    }
  }

  // Turning around, the ship narrows to its nose and opens on its other side.
  function drawShip() {
    const right = shipTurn >= 0
    const rack = right ? SHIP.rack : SHIP.width - SHIP.rack
    context.save()
    context.translate(shipX * width, (-37 + Math.sin(line.now / 1700) * 5) * unit)
    context.scale(unit * Math.max(0.16, Math.abs(shipTurn)), unit)
    picture(right ? 'airship' : 'airship-left', -rack, 0, SHIP.width, SHIP.height)
    context.restore()
  }

  function drawCanopy(open: number) {
    const wide = CANOPY.width * (0.3 + 0.7 * open)
    const tall = CANOPY.height * (0.55 + 0.45 * open)
    const bottom = -CRATE.height / 2 + CANOPY.height - CANOPY.above
    picture('canopy', -wide / 2, bottom - tall, wide, tall)
  }

  // Everything under a parachute swings from its top.
  function hang(place: Place, tilt: number, size: number, paint: () => void) {
    const arm = (CRATE.height / 2 + CANOPY.above) * size
    context.save()
    context.translate(place.x, place.y - arm)
    context.rotate(tilt)
    context.translate(0, arm)
    context.scale(size, size)
    paint()
    context.restore()
  }

  const swing = (crate: Crate) => Math.sin(line.now / 950 + crate.key * 2) * 0.055

  function drawFalling(crate: Crate) {
    const depth = depthOf(crate, line.now)
    const place = placeOf(crate, line.now)
    const open = ease((line.now - crate.droppedAt) / 480)
    const warning = depth > WARNING_FROM
    const shadow = fade(0.15, 1, depth)
    context.fillStyle = warning
      ? `rgba(${EMBER}, ${0.45 * shadow})`
      : `rgba(0, 0, 0, ${0.5 * shadow})`
    context.beginPath()
    const reach = (60 + 60 * shadow) * crateUnit
    context.ellipse(place.x, ground + 7 * unit, reach, 6 * crateUnit, 0, 0, Math.PI * 2)
    context.fill()
    if (warning) {
      const beat = 0.5 + 0.5 * Math.sin(line.now / 90)
      light(place.x, place.y, 190 * crateUnit, EMBER, 0.22 + 0.2 * beat)
    }
    hang(place, swing(crate), crateUnit * (0.5 + 0.5 * open), () => {
      drawCanopy(open)
      drawBox(crate, warning)
    })
    light(place.x, place.y, 150 * crateUnit, GOLD, 0.1)
  }

  function drawBox(crate: Crate, warning: boolean) {
    const { word, meaning } = lineWords[crate.word]
    const { width: w, height: h } = CRATE
    picture(warning ? 'crate-warn' : 'crate', -w / 2, -h / 2, w, h)
    context.textAlign = 'center'
    // The first round gives the answer away. After that it has to be known.
    const hinted = crate.round === 0
    text(meaning, 0, hinted ? 0 : 9, `700 ${hinted ? 25 : 28}px ${sans}`, '#11131f')
    if (hinted) text(word, 0, 23, `600 18px ${sans}`, '#2b50e0')
  }

  function drawLanded(crate: Crate) {
    const since = line.now - crate.endedAt
    const place = placeOf(crate, crate.endedAt)
    const gone = fade(700, 1400, since)
    context.globalAlpha = 1 - gone
    context.save()
    context.translate(place.x, place.y + 4)
    context.rotate(0.05 * ease(since / 300))
    context.scale(crateUnit, crateUnit)
    drawBox(crate, true)
    context.restore()
    context.globalAlpha = 1
    light(place.x, ground, 260 * crateUnit, EMBER, 0.7 * (1 - fade(0, 900, since)))
    context.globalAlpha = 1 - gone
    context.textAlign = 'center'
    const size = Math.max(12, 15 * unit)
    const y = place.y - 62 * crateUnit
    text('Missed. It will fall again.', place.x, y, `600 ${size}px ${sans}`, '#ffd9cd')
    context.globalAlpha = 1
  }

  function drawBeam(from: Place, to: Place, since: number) {
    const strength = 1 - fade(BEAM_MS * 0.45, BEAM_MS * 1.5, since)
    if (strength <= 0) return
    const tip = ease(since / HIT_MS)
    const angle = Math.atan2(to.y - from.y, to.x - from.x)
    const start = {
      x: from.x + Math.cos(angle) * CANNON.length * unit,
      y: from.y + Math.sin(angle) * CANNON.length * unit,
    }
    const end = { x: start.x + (to.x - start.x) * tip, y: start.y + (to.y - start.y) * tip }
    context.globalCompositeOperation = 'lighter'
    context.lineCap = 'round'
    for (const [wide, alpha] of [
      [34, 0.1],
      [18, 0.22],
      [8, 0.6],
      [3, 1],
    ]) {
      context.strokeStyle = `rgba(${wide > 5 ? CYAN : ICE}, ${alpha * strength})`
      context.lineWidth = wide * unit * (0.5 + 0.5 * strength)
      context.beginPath()
      context.moveTo(start.x, start.y)
      context.lineTo(end.x, end.y)
      context.stroke()
    }
    context.globalCompositeOperation = 'source-over'
    light(start.x, start.y, 120 * unit, ICE, 0.95 * strength)
  }

  function drawCaught(crate: Crate) {
    const since = line.now - crate.endedAt
    const place = placeOf(crate, crate.endedAt)
    if (since < HIT_MS) {
      hang(place, swing(crate), crateUnit, () => {
        drawCanopy(1)
        drawBox(crate, false)
      })
    }
    drawBeam(cannon(), place, since)
    const burst = (since - HIT_MS) / (BURST_MS - HIT_MS)
    if (burst <= 0 || burst >= 1) return
    const out = ease(burst)

    // With nothing to carry, the parachute drifts up and away.
    context.save()
    context.globalAlpha = 1 - burst
    context.translate(place.x + 70 * crateUnit * out, place.y - 120 * crateUnit * burst)
    context.rotate(0.5 * out)
    context.scale(crateUnit, crateUnit)
    drawCanopy(1 - 0.35 * burst)
    context.restore()

    // The crate comes apart along a grid of eight.
    const box = art.get('crate')
    if (box) {
      const cellWidth = box.width / 4
      const cellHeight = box.height / 2
      for (let cell = 0; cell < 8; cell++) {
        const column = cell % 4
        const row = Math.floor(cell / 4)
        const push = 1 + scatter(cell + crate.key * 9) * 1.5
        const x = (column - 1.5) * 60 * (1 + out * push * 1.1)
        const y = (row - 0.5) * 46 * (1 + out * push * 2.4) + 230 * burst * burst
        context.save()
        context.globalAlpha = 1 - fade(0.35, 0.85, burst)
        context.translate(place.x + x * crateUnit, place.y + y * crateUnit)
        context.rotate((scatter(cell + crate.key) - 0.5) * 7 * out)
        context.scale(crateUnit, crateUnit)
        context.drawImage(
          box,
          column * cellWidth,
          row * cellHeight,
          cellWidth,
          cellHeight,
          -30,
          -23,
          60,
          46,
        )
        context.restore()
      }
    }

    const flash = 1 - fade(0, 0.32, burst)
    light(place.x, place.y, 330 * crateUnit * (0.4 + out), GOLD, 0.95 * flash)
    light(place.x, place.y, 150 * crateUnit, ICE, flash)
    context.globalCompositeOperation = 'lighter'
    for (const [delay, color] of [
      [0, CYAN],
      [0.1, GOLD],
    ] as const) {
      const ring = fade(delay, delay + 0.55, burst)
      if (ring <= 0 || ring >= 1) continue
      context.strokeStyle = `rgba(${color}, ${0.8 * (1 - ring)})`
      context.lineWidth = 7 * crateUnit * (1 - ring) + 0.5
      context.beginPath()
      context.arc(place.x, place.y, 190 * crateUnit * ease(ring), 0, Math.PI * 2)
      context.stroke()
    }
    for (let spark = 0; spark < SPARKS; spark++) {
      const angle = scatter(spark + crate.key * 31) * Math.PI * 2
      const far = (70 + 190 * scatter(spark * 3 + crate.key)) * crateUnit
      const at = (share: number): Place => ({
        x: place.x + Math.cos(angle) * far * ease(share),
        y: place.y + Math.sin(angle) * far * ease(share) + 150 * crateUnit * share * share,
      })
      const head = at(burst)
      const tail = at(Math.max(0, burst - 0.06))
      const color = spark % 3 === 0 ? ICE : GOLD
      context.strokeStyle = `rgba(${color}, ${1 - fade(0.3, 0.9, burst)})`
      context.lineWidth = (1.2 + 2 * scatter(spark)) * crateUnit
      context.beginPath()
      context.moveTo(tail.x, tail.y)
      context.lineTo(head.x, head.y)
      context.stroke()
    }
    context.globalCompositeOperation = 'source-over'

    context.globalAlpha = fade(0.03, 0.14, burst) * (1 - fade(0.68, 1, burst))
    context.textAlign = 'center'
    const size = (46 + 16 * ease(burst * 3)) * crateUnit
    shining(lineWords[crate.word].word, place.x, place.y + 14 * crateUnit - 26 * out, size, CYAN)
    context.globalAlpha = 1
  }

  // The caught words leave the places they were caught at and line up.
  function drawSentence(since: number) {
    context.fillStyle = `rgba(4, 6, 26, ${0.5 * ease(since / 900)})`
    context.fillRect(0, 0, width, height)
    const size = clamp(width * 0.048, 42, 86)
    const space = size * 0.27
    context.font = `700 ${size}px ${sans}`
    const widths = lineSentence.map((part) => context.measureText(part.text).width)
    const rows: number[][] = []
    let used = 0
    for (const [at, partWidth] of widths.entries()) {
      if (rows.length === 0 || used + partWidth > width * 0.88) {
        rows.push([])
        used = 0
      }
      rows[rows.length - 1].push(at)
      used += partWidth + space
    }
    const top = height * 0.44 - ((rows.length - 1) * size * 1.1) / 2
    const settled = fade(2400, 3200, since)
    light(width / 2, top, width * 0.42, VIOLET, 0.3 * settled)
    let landing = 0
    for (const [row, parts] of rows.entries()) {
      const rowWidth = parts.reduce((sum, at) => sum + widths[at], 0) + space * (parts.length - 1)
      let x = (width - rowWidth) / 2
      for (const at of parts) {
        const part = lineSentence[at]
        const y = top + row * size * 1.1
        const word = lineWords.findIndex((each) => each.word === part.word)
        const from = word < 0 ? undefined : lastCatch.get(word)
        const share = from
          ? ease((since - 250 - landing++ * 280) / 1000)
          : ease((since - 1700) / 700)
        const here = {
          x: from ? from.x + (x - from.x) * share : x,
          y: from ? from.y + (y - from.y) * share : y + 14 * (1 - share),
        }
        context.globalAlpha = from ? fade(150, 450, since) : share
        context.textAlign = 'left'
        if (from) shining(part.text, here.x, here.y, size, CYAN, 1.3 - 0.6 * settled)
        else text(part.text, here.x, here.y, `700 ${size}px ${sans}`, '#aeb9da')
        x += widths[at] + space
      }
    }
    context.globalAlpha = ease((since - 2600) / 800)
    context.textAlign = 'center'
    const below = top + rows.length * size * 1.1 + size * 0.1
    const small = clamp(width * 0.018, 16, 24)
    text(lineSentenceMeaning, width / 2, below, `500 ${small}px ${sans}`, '#d9c8ff')
    context.globalAlpha = 1
  }

  function draw() {
    if (width === 0) return
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.globalAlpha = 1
    context.clearRect(0, 0, width, height)
    context.textBaseline = 'alphabetic'
    context.save()
    if (shake > 0.05) {
      context.translate(Math.sin(line.now / 17) * shake, Math.cos(line.now / 23) * shake)
    }
    drawSky()
    drawBases()
    if (line.sentenceAt === null) drawRounds()
    for (const crate of line.crates) if (crate.end === 'landed') drawLanded(crate)
    // Behind the crates still falling, so a burst never hides a meaning.
    for (const crate of line.crates) if (crate.end === 'caught') drawCaught(crate)
    for (const crate of line.crates) if (!crate.end) drawFalling(crate)
    drawShip()
    context.restore()
    if (line.sentenceAt !== null) drawSentence(line.now - line.sentenceAt)
  }

  function report() {
    const next: LineReport = {
      visitor: line.visitor,
      round: line.round,
      typed: learnerTyping(line),
      reaction: reactionMs(line),
      sentence: line.sentenceAt !== null,
    }
    const now = JSON.stringify(next)
    if (now === reported) return
    reported = now
    onReport(next)
  }

  function note(event: LineEvent) {
    if (!reducedMotion) shake = event.kind === 'caught' ? 5 : 8
    if (event.kind !== 'caught') return
    lastCatch.set(event.crate.word, placeOf(event.crate, event.crate.endedAt))
    onCatch(lineWords[event.crate.word].word)
  }

  // Where the cannon points: the crate just hit, or the lowest one in the air.
  function cannonTurn(): number {
    const hit = line.crates.findLast(
      (crate) => crate.end === 'caught' && line.now - crate.endedAt < 450,
    )
    const target = hit ?? line.crates.find((crate) => !crate.end)
    if (!target) return -0.9
    const place = placeOf(target, hit ? hit.endedAt : line.now)
    return Math.atan2(place.y - cannon().y, place.x - cannon().x)
  }

  function advance(ms: number) {
    for (const event of step(line, ms)) note(event)
    shake *= Math.exp(-ms / 110)
    aim += (cannonTurn() - aim) * (1 - Math.exp(-ms / 70))
    const coming = line.queue[0]
    if (!coming) return
    const pull = line.nextDropAt - line.now < 900 ? 0.0055 : 0.0012
    const way = laneX(coming.lane) / width - shipX
    shipX += way * (1 - Math.exp(-ms * pull))
    // Only a long way back is worth turning for.
    if (Math.abs(way) > 0.2) shipHeading = Math.sign(way)
    shipTurn = clamp(shipTurn + (shipHeading * ms) / 240, -1, 1)
  }

  function frame(now: number) {
    frameHandle = requestAnimationFrame(frame)
    const elapsed = previous === 0 ? 1000 / 60 : Math.min(LONGEST_FRAME_MS, now - previous)
    previous = now
    if (!playing || width === 0) return
    advance(elapsed)
    draw()
    report()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  if (reducedMotion && width > 0) {
    for (let ms = 0; ms < STILL_MS; ms += 20) advance(20)
    draw()
    report()
  }

  return {
    setActive(active) {
      cancelAnimationFrame(frameHandle)
      previous = 0
      if (active) frameHandle = requestAnimationFrame(frame)
    },
    setPlaying(next) {
      playing = next
    },
    restart(visitor) {
      line = createLine(visitor)
      report()
    },
    answer(typed) {
      const event = answer(line, typed)
      if (event) {
        note(event)
        aim = cannonTurn()
      }
      return event !== null
    },
    stop() {
      cancelAnimationFrame(frameHandle)
      observer.disconnect()
    },
  }
}
