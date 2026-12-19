// The figure of the account platform: two products in conversation with one
// core. A product sends a handful of its own dots up as a request. The core
// ripples, turns them blue, and sends the same dots back as the answer, which
// lights the product up.
import { type DotOut, type Formation, type Label, smooth, TAU, TONE } from './dots.ts'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const CORE = { x: 0, y: -0.44, ring: 0.34, disc: 0.275 }
const PRODUCT = { ring: 0.23, disc: 0.175 }
const PRODUCTS = [
  { x: -0.6, y: 0.52, side: -1, name: 'TaskFord' },
  { x: 0.6, y: 0.52, side: 1, name: 'AssetLoom' },
]
// What a product asks of the core, and what it hears back. Kept under 15
// letters, so the words fit beside the lanes on a phone. Signing in comes first:
// TaskFord opens with the first line. AssetLoom starts halfway down, but its
// first request leaves before the figure has settled, so the one after it is
// the first that anybody sees.
const MESSAGES = [
  { ask: 'sign in', answer: 'signed in' },
  { ask: 'enter 2FA code', answer: 'code accepted' },
  { ask: 'choose a plan', answer: 'plan is active' },
  { ask: 'add a teammate', answer: 'teammate added' },
  { ask: 'Microsoft SSO', answer: 'signed in' },
  { ask: 'reset password', answer: 'password reset' },
  { ask: 'Google sign-in', answer: 'signed in' },
  { ask: 'sign up', answer: 'account ready' },
  { ask: 'change plan', answer: 'plan changed' },
  { ask: 'give a role', answer: 'role given' },
]
// The products start half the list apart, so they never say the same thing.
const APART = MESSAGES.length / 2

// ---------------------------------------------------------------------------
// The timing of one exchange, in seconds. Both ways take the same three steps:
// gather at the door, cross over, spread out on the other side.
// ---------------------------------------------------------------------------

const GATHER = 0.37
const CROSS = 0.72
const SPREAD = 0.37
// How far the last dot of a message trails the first: this draws the tail.
const TRAIL = 0.27
const ANSWER_AT = 1.8
const ARRIVE = GATHER + CROSS
// A product asks again before the last answer is home, so two of its exchanges
// are always under way, each with its own dots.
const EVERY = 6.2 / 3
const UNDER_WAY = 2
// The first request leaves once the dots have settled into the figure.
const FIRST_ASK = 1.2
// Requests going up and answers coming down, all in mid-flight.
const STILL = FIRST_ASK + 0.8

const RIPPLE_SPEED = 1.25
const RIPPLE_WIDTH = 0.09
const DOOR_GAP = 0.05
const LANE_OFFSET = 0.05
const MESSAGE_RADIUS = 0.042
const HEAD_SHARE = 0.5

type Spot = { x: number; y: number }

// An even, round fill. `slot` runs from 0 to `slots`.
function inDisc(center: Spot, radius: number, slot: number, slots: number): Spot {
  const reach = radius * Math.sqrt((slot + 0.5) / Math.max(1, slots))
  const angle = slot * GOLDEN_ANGLE
  return { x: center.x + reach * Math.cos(angle), y: center.y + reach * Math.sin(angle) }
}

// Fills a disc and frees `guests` of its spots for messages. They are taken at
// an even pace along the spiral, so the disc looks whole with or without them.
function seatDisc(center: Spot, radius: number, own: number, guests: number) {
  const slots = own + guests
  const ownSpots: Spot[] = []
  const guestSpots: Spot[] = []
  for (let slot = 0; slot < slots; slot++) {
    const taken = Math.floor(((slot + 1) * guests) / slots) > Math.floor((slot * guests) / slots)
    const spots = taken ? guestSpots : ownSpots
    spots.push(inDisc(center, radius, slot, slots))
  }
  return { ownSpots, guestSpots }
}

// The way between one product and the core. `up` carries requests, `down` answers.
const links = PRODUCTS.map((product) => {
  const length = Math.hypot(product.x - CORE.x, product.y - CORE.y)
  const dirX = (product.x - CORE.x) / length
  const dirY = (product.y - CORE.y) / length
  const at = (distance: number, offset: number): Spot => ({
    x: CORE.x + dirX * distance - dirY * offset,
    y: CORE.y + dirY * distance + dirX * offset,
  })
  const coreDoor = CORE.ring + DOOR_GAP
  const productDoor = length - PRODUCT.ring - DOOR_GAP
  return {
    dirX,
    dirY,
    middle: at((coreDoor + productDoor) / 2, 0),
    up: { from: at(productDoor, LANE_OFFSET), to: at(coreDoor, LANE_OFFSET) },
    down: { from: at(coreDoor, -LANE_OFFSET), to: at(productDoor, -LANE_OFFSET) },
  }
})

// Seconds on the clock of a product. It asks at every multiple of EVERY, and
// the two products take turns. The head start is a whole number of rounds.
function clockOf(product: number, time: number): number {
  return time - FIRST_ASK + (UNDER_WAY * MESSAGES.length + product / 2) * EVERY
}

// Seconds since the last of a product's moments that come `at` after it asks.
function sinceLast(clock: number, at: number): number {
  return (((clock - at) % EVERY) + EVERY) % EVERY
}

function createLabels(): Label[] {
  const labels: Label[] = [
    { x: CORE.x, y: CORE.y - CORE.ring - 0.13, text: 'sign-in + billing core' },
    ...PRODUCTS.map(({ x, y, name }) => ({ x, y: y + PRODUCT.ring + 0.12, text: name })),
  ]
  PRODUCTS.forEach(({ side }, product) => {
    const { middle, dirX, dirY } = links[product]
    MESSAGES.forEach(({ ask, answer }, message) => {
      // Both can be heard at once, so each has its own line.
      for (const [text, start, line] of [
        [ask, 0, -0.055],
        [answer, ANSWER_AT, 0.055],
      ] as const) {
        labels.push({
          x: middle.x + side * 0.17 + dirX * line,
          y: middle.y + dirY * line,
          text,
          align: side < 0 ? 'right' : 'left',
          tone: start === 0 ? TONE.ink : TONE.blue,
          alphaAt: (time) => {
            const clock = clockOf(product, time) - start
            const exchange = Math.floor(clock / EVERY)
            if ((exchange + product * APART) % MESSAGES.length !== message) return 0
            const since = clock - exchange * EVERY
            return smooth((since - 0.15) / 0.2) * (1 - smooth((since - ARRIVE - 0.35) / 0.25))
          },
        })
      }
    })
  })
  return labels
}

type Place = (out: DotOut) => void

export function createHub(count: number): Formation {
  const share = (part: number) => Math.floor(count * part)
  const messageDots = share(0.055)
  const laneDots = share(0.012)
  const productRingDots = share(0.08)
  const productDots = share(0.08)
  const coreRingDots = share(0.13)

  const places: Place[] = []
  const clocks = [0, 0]
  let frameTime = Number.NaN

  // How strongly the ring of a ripple is passing a spot, from 0 to 1.
  const crest = (since: number, distance: number) => {
    const off = (since * RIPPLE_SPEED - distance) / RIPPLE_WIDTH
    return Math.exp(-off * off)
  }
  const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

  // How lit a spot in a product is. An answer spreads light from the door, and
  // the next request takes it away again the same way.
  const litAt = (product: number, distance: number) => {
    const answered = sinceLast(clocks[product], ANSWER_AT + ARRIVE)
    const asked = sinceLast(clocks[product], 0)
    const delay = distance / RIPPLE_SPEED
    if (answered < asked) return smooth((answered - delay) / 0.2)
    return 1 - smooth((asked - delay) / 0.2)
  }

  function addMessage(product: number, turn: number, homes: Spot[], seats: Spot[]) {
    const link = links[product]
    const round = UNDER_WAY * EVERY
    homes.forEach((home, index) => {
      const seat = seats[index]
      const homeDistance = apart(home, link.down.to)
      // Half of the dots are the round head, the others a tail that narrows.
      const part = (index + 0.5) / homes.length
      const late = Math.max(0, part - HEAD_SHARE) / (1 - HEAD_SHARE)
      const width = late === 0 ? MESSAGE_RADIUS : MESSAGE_RADIUS * 0.75 * (1 - 0.85 * late)
      const wide = width * Math.sqrt(late === 0 ? part / HEAD_SHARE : (index * 0.618034) % 1)
      const inX = wide * Math.cos(index * GOLDEN_ANGLE)
      const inY = wide * Math.sin(index * GOLDEN_ANGLE)

      places.push((out) => {
        const clock = (clocks[product] - turn * EVERY) % round
        const answering = clock >= ANSWER_AT
        const since = clock - (answering ? ANSWER_AT : 0) - late * TRAIL
        const lane = answering ? link.down : link.up
        const start = answering ? seat : home
        const end = answering ? home : seat
        const gone = smooth(since / GATHER)
        const over = smooth((since - GATHER) / CROSS)
        const into = smooth((since - ARRIVE) / SPREAD)
        const x = lane.from.x + (lane.to.x - lane.from.x) * over + inX
        const y = lane.from.y + (lane.to.y - lane.from.y) * over + inY
        out.x = start.x + (x - start.x) * gone + (end.x - x) * into
        out.y = start.y + (y - start.y) * gone + (end.y - y) * into
        const carried = gone * (1 - into)
        const atHome = answering ? into > 0 : into === 0
        const still = atHome ? 0.4 + 0.55 * litAt(product, homeDistance) : 0.9
        out.alpha = still + (1 - still) * carried
        out.size = 1.15 + (0.75 - 0.5 * late) * carried
        // The core turns a request into its answer.
        if (answering) out.tone = TONE.blue
        else if (gone === 0 && litAt(product, homeDistance) > 0.5) out.tone = TONE.blue
        else out.tone = into > 0.6 ? TONE.blue : TONE.ink
      })
    })
  }

  // Messages take turns, so one set of free seats serves them all.
  const coreDots =
    count -
    coreRingDots -
    2 * (UNDER_WAY * messageDots + productDots + productRingDots + 2 * laneDots)
  const coreDisc = seatDisc(CORE, CORE.disc, coreDots, messageDots)

  links.forEach((link, product) => {
    const center = PRODUCTS[product]
    const door = link.down.to

    const { ownSpots, guestSpots } = seatDisc(center, PRODUCT.disc, productDots, messageDots)

    for (const spot of ownSpots) {
      const distance = apart(spot, door)
      places.push((out) => {
        const lit = litAt(product, distance)
        const wave = crest(sinceLast(clocks[product], ANSWER_AT + ARRIVE), distance)
        out.x = spot.x
        out.y = spot.y
        out.tone = lit > 0.5 ? TONE.blue : TONE.ink
        out.alpha = 0.4 + 0.55 * lit
        out.size = 1 + 0.2 * lit + 0.7 * wave
      })
    }

    for (let index = 0; index < productRingDots; index++) {
      const turn = (index / productRingDots) * TAU
      const x = center.x + PRODUCT.ring * Math.cos(turn)
      const y = center.y + PRODUCT.ring * Math.sin(turn)
      const distance = apart({ x, y }, door)
      places.push((out) => {
        out.x = x
        out.y = y
        out.alpha = 0.95
        out.size = 1.25 + 0.9 * crest(sinceLast(clocks[product], ANSWER_AT + ARRIVE), distance)
        if (litAt(product, distance) > 0.5) out.tone = TONE.blue
      })
    }

    // A faint road under each direction, so the way is there between messages.
    for (const lane of [link.up, link.down]) {
      for (let index = 0; index < laneDots; index++) {
        const along = (index + 0.5) / laneDots
        places.push((out) => {
          out.x = lane.from.x + (lane.to.x - lane.from.x) * along
          out.y = lane.from.y + (lane.to.y - lane.from.y) * along
          out.alpha = 0.28
          out.size = 0.8
        })
      }
    }

    // The front of a message takes the spots nearest to the door on both sides.
    const nearest = (spots: Spot[], to: Spot) =>
      [...spots].sort((a, b) => apart(a, to) - apart(b, to))
    const homes = nearest(guestSpots, door)
    const seats = nearest(coreDisc.guestSpots, link.up.to)
    for (let turn = 0; turn < UNDER_WAY; turn++) addMessage(product, turn, homes, seats)
  })

  const coreWave = (distances: number[]) =>
    Math.max(
      ...distances.map((distance, product) => crest(sinceLast(clocks[product], ARRIVE), distance)),
    )

  for (let index = 0; index < coreRingDots; index++) {
    const turn = (index / coreRingDots) * TAU
    const x = CORE.x + CORE.ring * Math.cos(turn)
    const y = CORE.y + CORE.ring * Math.sin(turn)
    const distances = links.map((link) => apart({ x, y }, link.up.to))
    places.push((out) => {
      out.x = x
      out.y = y
      out.tone = TONE.blue
      out.alpha = 1
      out.size = 1.35 + 1.1 * coreWave(distances)
    })
  }
  for (const spot of coreDisc.ownSpots) {
    const distances = links.map((link) => apart(spot, link.up.to))
    places.push((out) => {
      const wave = coreWave(distances)
      out.x = spot.x
      out.y = spot.y
      out.alpha = 0.85 + 0.15 * wave
      out.size = 1.1 + 0.9 * wave
      if (wave > 0.3) out.tone = TONE.blue
    })
  }

  return {
    labels: createLabels(),
    startsOver: true,
    stillAt: STILL,
    place(index, time, out) {
      if (time !== frameTime) {
        frameTime = time
        clocks[0] = clockOf(0, time)
        clocks[1] = clockOf(1, time)
      }
      out.tone = TONE.ink
      places[index](out)
    },
  }
}
