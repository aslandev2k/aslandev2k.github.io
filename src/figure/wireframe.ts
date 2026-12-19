// The figure of Mocky: an idea becomes a flow, and a step of the flow becomes a
// screen. The flow grows out of the empty canvas one step at a time. Then its
// log in step opens into a phone, and a pointer fills it with ready-made parts
// dragged from the left. It ends with the two side by side.
import {
  createRandom,
  type DotOut,
  type Formation,
  type Label,
  smooth,
  TAU,
  TONE,
  type Tone,
} from './dots.ts'

const between = (from: number, to: number, progress: number) => from + (to - from) * progress
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
// A quick swell that starts and ends at 0 and peaks at 1, `width` seconds in.
const swell = (since: number, width: number) =>
  since <= 0 ? 0 : (since / width) * Math.exp(1 - since / width)

// ---------------------------------------------------------------------------
// Strokes: a shape is a list of strokes, spent on exactly `count` dots.
// ---------------------------------------------------------------------------

type Spot = [x: number, y: number]
type Look = { tone: Tone; alpha: number; size: number }
type Mark = Look & { x: number; y: number }
type Stroke = { look: Partial<Look>; weight: number; lay: (count: number) => Spot[] }

const PLAIN: Look = { tone: TONE.ink, alpha: 0.9, size: 1.15 }

function along(weight: number, look: Partial<Look>, at: (turn: number) => Spot): Stroke {
  return {
    look,
    weight,
    lay: (count) => Array.from({ length: count }, (_, step) => at((step + 0.5) / count)),
  }
}

function line(x1: number, y1: number, x2: number, y2: number, look: Partial<Look> = {}): Stroke {
  return along(Math.hypot(x2 - x1, y2 - y1), look, (turn) => [
    between(x1, x2, turn),
    between(y1, y2, turn),
  ])
}

function path(corners: Spot[], look: Partial<Look> = {}): Stroke[] {
  return corners.slice(1).map(([x, y], index) => line(...corners[index], x, y, look))
}

// Part of an ellipse, from one angle to another, in turns. 0 points right.
function arc(
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  look: Partial<Look> = {},
  from = 0,
  to = 1,
): Stroke {
  const length = (TAU * (radiusX + radiusY) * Math.abs(to - from)) / 2
  return along(length, look, (turn) => {
    const angle = between(from, to, turn) * TAU
    return [x + radiusX * Math.cos(angle), y + radiusY * Math.sin(angle)]
  })
}

// A rounded outline around a center, clockwise from the top left.
function frame(x: number, y: number, halfX: number, halfY: number, corner: number, look = {}) {
  const left = x - halfX
  const right = x + halfX
  const top = y - halfY
  const bottom = y + halfY
  return [
    line(left + corner, top, right - corner, top, look),
    arc(right - corner, top + corner, corner, corner, look, -0.25, 0),
    line(right, top + corner, right, bottom - corner, look),
    arc(right - corner, bottom - corner, corner, corner, look, 0, 0.25),
    line(right - corner, bottom, left + corner, bottom, look),
    arc(left + corner, bottom - corner, corner, corner, look, 0.25, 0.5),
    line(left, bottom - corner, left, top + corner, look),
    arc(left + corner, top + corner, corner, corner, look, 0.5, 0.75),
  ]
}

// Rows of dots that read as a solid block.
function solid(
  x: number,
  y: number,
  halfX: number,
  halfY: number,
  rows: number,
  look: Partial<Look> = {},
): Stroke {
  return {
    look,
    weight: 2 * halfX * rows,
    lay(count) {
      const columns = Math.max(1, Math.floor(count / rows))
      return Array.from({ length: count }, (_, index) => {
        // The few dots left over hide under the first ones.
        const spot = index % (columns * rows)
        return [
          x - halfX + ((Math.floor(spot / rows) + 0.5) / columns) * 2 * halfX,
          y - halfY + (((spot % rows) + 0.5) / rows) * 2 * halfY,
        ]
      })
    },
  }
}

// Rings inside rings, which stay crisp even when the disc is small.
function disc(x: number, y: number, radius: number, look: Partial<Look> = {}): Stroke {
  const rings = Math.max(1, Math.round(radius / 0.019))
  const radii = Array.from({ length: rings }, (_, ring) => radius * (1 - ring / rings))
  return {
    look,
    weight: radii.reduce((sum, ring) => sum + TAU * ring, 0),
    lay(count) {
      const shares = shareOut(radii, count)
      return radii.flatMap((ring, index) => arc(x, y, ring, ring).lay(shares[index]))
    },
  }
}

// `weights` shared out over `count` dots, so the shares always add up.
function shareOut(weights: number[], count: number): number[] {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let weightSoFar = 0
  let dotsSoFar = 0
  return weights.map((weight) => {
    weightSoFar += weight
    const dots = Math.round((count * weightSoFar) / total) - dotsSoFar
    dotsSoFar += dots
    return dots
  })
}

function trace(strokes: Stroke[], count: number): Mark[] {
  const shares = shareOut(
    strokes.map((stroke) => stroke.weight),
    count,
  )
  return strokes.flatMap(({ look, lay }, index) =>
    lay(shares[index]).map(([x, y]) => ({ ...PLAIN, ...look, x, y })),
  )
}

// ---------------------------------------------------------------------------
// The flow: how a visitor signs in. Nodes are drawn around their own center.
// ---------------------------------------------------------------------------

function screenNode(content: Stroke[]): Stroke[] {
  return [...frame(0, 0, 0.115, 0.175, 0.03, { tone: TONE.blue, size: 1.25 }), ...content]
}

const person = [
  arc(0, 0, 0.155, 0.155, { size: 1.25 }),
  disc(0, -0.045, 0.047),
  arc(0, 0.095, 0.085, 0.07, {}, 0.5, 1),
  line(-0.085, 0.095, 0.085, 0.095),
]
const logIn = screenNode([
  line(-0.07, -0.08, 0.07, -0.08),
  line(-0.07, -0.02, 0.07, -0.02),
  solid(0, 0.07, 0.07, 0.027, 3, { tone: TONE.blue }),
])
const question = [
  ...path(
    [
      [0, -0.175],
      [0.19, 0],
      [0, 0.175],
      [-0.19, 0],
      [0, -0.175],
    ],
    { tone: TONE.gold, size: 1.3 },
  ),
  arc(0, -0.035, 0.037, 0.037, {}, 0.5, 1.2),
  line(0.012, 0.0, 0, 0.032),
  disc(0, 0.07, 0.011),
]
const signUp = screenNode([
  disc(0, -0.09, 0.033),
  line(-0.07, -0.015, 0.07, -0.015),
  line(-0.07, 0.035, 0.07, 0.035),
  solid(0, 0.105, 0.07, 0.027, 3, { tone: TONE.blue }),
])
const database = [
  arc(0, -0.115, 0.135, 0.045, { tone: TONE.red, size: 1.3 }),
  line(-0.135, -0.115, -0.135, 0.115, { tone: TONE.red }),
  line(0.135, -0.115, 0.135, 0.115, { tone: TONE.red }),
  arc(0, -0.04, 0.135, 0.045, { tone: TONE.red }, 0, 0.5),
  arc(0, 0.037, 0.135, 0.045, { tone: TONE.red }, 0, 0.5),
  arc(0, 0.115, 0.135, 0.045, { tone: TONE.red, size: 1.3 }, 0, 0.5),
]
const mail = [
  ...frame(0, 0, 0.18, 0.125, 0.02, { size: 1.25 }),
  ...path([
    [-0.165, -0.105],
    [0, 0.03],
    [0.165, -0.105],
  ]),
]
const home = screenNode([
  solid(0, -0.085, 0.07, 0.045, 4, { tone: TONE.gold }),
  line(-0.07, 0.005, 0.07, 0.005),
  line(-0.07, 0.05, 0.03, 0.05),
  line(-0.07, 0.095, 0.05, 0.095),
])
const done = [
  arc(0, 0, 0.155, 0.155, { tone: TONE.blue, size: 1.4 }),
  ...path(
    [
      [-0.07, 0.005],
      [-0.02, 0.055],
      [0.075, -0.05],
    ],
    { tone: TONE.blue, size: 1.5 },
  ),
]

// `column` and `row` run from -1 to 1. `turn` is how far along the flow a node
// is, which is when the light that runs through the finished flow gets there.
// `halfX` and `halfY` are where its arrows start and stop.
type FlowNode = {
  name: string
  strokes: Stroke[]
  column: number
  row: number
  turn: number
  halfX: number
  halfY: number
  nameAbove: boolean
  // The nodes it is reached from.
  after: number[]
}

// In the order they are drawn: the way round for a new visitor, then the short cut.
const LOG_IN = 1
const nodes: FlowNode[] = [
  { name: 'visitor', strokes: person, column: -1, row: -1, turn: 0, after: [] },
  { name: 'log in', strokes: logIn, column: 0, row: -1, turn: 1, after: [0] },
  { name: 'has account?', strokes: question, column: 0, row: 0, turn: 2, after: [LOG_IN] },
  { name: 'sign up', strokes: signUp, column: -1, row: 0, turn: 3, after: [2] },
  { name: 'accounts', strokes: database, column: -1, row: 1, turn: 4, after: [3] },
  { name: 'welcome email', strokes: mail, column: 0, row: 1, turn: 5, after: [4] },
  { name: 'home', strokes: home, column: 1, row: 0, turn: 3, after: [2] },
  { name: 'done', strokes: done, column: 1, row: 1, turn: 6, after: [5, 6] },
].map((node) => {
  const spots = node.strokes.flatMap((stroke) => stroke.lay(24))
  return {
    ...node,
    halfX: Math.max(...spots.map(([x]) => Math.abs(x))),
    halfY: Math.max(...spots.map(([, y]) => Math.abs(y))),
    // A name never sits where an arrow comes in or goes out.
    nameAbove: node.row === -1 || (node.row === 0 && node.column !== 0),
  }
})
const LAST_TURN = 6

// The same flow is drawn twice: across the whole stage, then small.
type FlowView = {
  x: number
  y: number
  pitchX: number
  pitchY: number
  scale: number
  gap: number
  head: number
}
const WHOLE: FlowView = { x: 0, y: 0, pitchX: 0.72, pitchY: 0.62, scale: 1, gap: 0.04, head: 0.035 }
const SMALL: FlowView = {
  x: -0.655,
  y: 0,
  pitchX: 0.25,
  pitchY: 0.44,
  scale: 0.48,
  gap: 0.02,
  head: 0,
}
const nodeX = (node: FlowNode, view: FlowView) => view.x + node.column * view.pitchX
const nodeY = (node: FlowNode, view: FlowView) => view.y + node.row * view.pitchY

// What a dot needs to know to be drawn in its turn and to light up in its turn.
type FlowMark = Mark & { node: number; isArrow: boolean; wait: number; turn: number }

function arrowStrokes(from: FlowNode, to: FlowNode, view: FlowView): Stroke[] {
  const stepX = Math.sign(to.column - from.column)
  const stepY = Math.sign(to.row - from.row)
  const reach = (node: FlowNode) => (stepX !== 0 ? node.halfX : node.halfY) * view.scale + view.gap
  const x1 = nodeX(from, view) + stepX * reach(from)
  const y1 = nodeY(from, view) + stepY * reach(from)
  const x2 = nodeX(to, view) - stepX * reach(to)
  const y2 = nodeY(to, view) - stepY * reach(to)
  const look = { alpha: 0.75, size: 1 }
  if (view.head === 0) return [line(x1, y1, x2, y2, look)]
  const backX = x2 - stepX * view.head
  const backY = y2 - stepY * view.head
  const sideX = stepY * view.head * 0.75
  const sideY = stepX * view.head * 0.75
  return [
    line(x1, y1, x2, y2, look),
    line(x2, y2, backX + sideX, backY + sideY, { size: 1.15 }),
    line(x2, y2, backX - sideX, backY - sideY, { size: 1.15 }),
  ]
}

function layFlow(count: number, view: FlowView, seed: number): FlowMark[] {
  const random = createRandom(seed)
  const arrows = nodes.flatMap((to, index) =>
    to.after.map((from) => ({ from: nodes[from], to, index })),
  )
  const weightOf = (strokes: Stroke[]) => strokes.reduce((sum, stroke) => sum + stroke.weight, 0)
  const arrowLines = arrows.map(({ from, to }) => arrowStrokes(from, to, view))
  const shares = shareOut(
    [
      ...nodes.map((node) => weightOf(node.strokes) * view.scale),
      ...arrowLines.map((strokes) => weightOf(strokes) * 0.75),
    ],
    count,
  )
  const nodeMarks = nodes.flatMap((node, index) =>
    trace(node.strokes, shares[index]).map((mark) => ({
      ...mark,
      x: nodeX(node, view) + mark.x * view.scale,
      y: nodeY(node, view) + mark.y * view.scale,
      node: index,
      isArrow: false,
      wait: random(),
      turn: node.turn,
    })),
  )
  const arrowMarks = arrows.flatMap(({ from, to, index }, arrow) => {
    const marks = trace(arrowLines[arrow], shares[nodes.length + arrow])
    const spanX = Math.abs(nodeX(to, view) - nodeX(from, view))
    const spanY = Math.abs(nodeY(to, view) - nodeY(from, view))
    return marks.map((mark) => {
      const walked = Math.abs(mark.x - nodeX(from, view)) / (spanX || Number.POSITIVE_INFINITY)
      const fallen = Math.abs(mark.y - nodeY(from, view)) / (spanY || Number.POSITIVE_INFINITY)
      const wait = spanX > 0 ? walked : fallen
      return { ...mark, node: index, isArrow: true, wait, turn: between(from.turn, to.turn, wait) }
    })
  })
  return [...nodeMarks, ...arrowMarks]
}

// ---------------------------------------------------------------------------
// The screen on the right, and the parts waiting in a column on the left.
// ---------------------------------------------------------------------------

const PHONE_X = 0.48
const PHONE_HALF_X = 0.45
const PHONE_HALF_Y = 0.91
const FIELD = 0.335
const SHELF_X = -0.73
const SHELF_HALF_X = 0.23
const SHELF_HALF_Y = 0.13
const SHELF_PITCH = 0.312
const SHELF_ROWS = 6

const phone: Stroke[] = [
  ...frame(PHONE_X, 0, PHONE_HALF_X, PHONE_HALF_Y, 0.11, { size: 1.35 }),
  ...path(
    [
      [PHONE_X - 0.15, -PHONE_HALF_Y],
      [PHONE_X - 0.12, -PHONE_HALF_Y + 0.055],
      [PHONE_X + 0.12, -PHONE_HALF_Y + 0.055],
      [PHONE_X + 0.15, -PHONE_HALF_Y],
    ],
    { size: 1.1 },
  ),
  line(PHONE_X - 0.11, PHONE_HALF_Y - 0.05, PHONE_X + 0.11, PHONE_HALF_Y - 0.05, { size: 1.2 }),
]

// `row` is its place on the shelf, `y` its place on the screen. `weight` is its
// share of the dots.
type Part = {
  strokes: Stroke[]
  // What stays on the shelf, when the part itself is too dense to draw faintly.
  ghost?: Stroke[]
  row: number
  y: number
  thumb: number
  weight: number
}

const inputBox = frame(0, 0, FIELD, 0.072, 0.025, { alpha: 0.75, size: 1.05 })
// In the order they are dragged: down the screen.
const parts: Part[] = [
  {
    strokes: [
      arc(0, 0, 0.18, 0.18, { tone: TONE.blue, size: 1.35 }),
      disc(0, -0.05, 0.058, { tone: TONE.blue }),
      arc(0, 0.125, 0.105, 0.085, { tone: TONE.blue }, 0.5, 1),
      line(-0.105, 0.125, 0.105, 0.125, { tone: TONE.blue }),
    ],
    row: 2,
    y: -0.58,
    thumb: 0.52,
    weight: 185,
  },
  {
    strokes: [
      solid(0, -0.022, 0.2, 0.022, 2, { size: 1.35 }),
      line(-0.13, 0.05, 0.13, 0.05, { alpha: 0.55 }),
    ],
    row: 0,
    y: -0.29,
    thumb: 0.7,
    weight: 85,
  },
  {
    strokes: [
      ...inputBox,
      disc(-0.27, 0, 0.026, { tone: TONE.gold }),
      line(-0.21, 0, 0.04, 0, { alpha: 0.7 }),
    ],
    row: 3,
    y: -0.08,
    thumb: 0.56,
    weight: 150,
  },
  {
    strokes: [
      ...inputBox,
      ...Array.from({ length: 7 }, (_, index) =>
        disc(-0.27 + index * 0.055, 0, 0.008, { tone: TONE.gold, size: 2 }),
      ),
    ],
    row: 5,
    y: 0.12,
    thumb: 0.56,
    weight: 155,
  },
  {
    strokes: [solid(0, 0, FIELD, 0.075, 7, { tone: TONE.blue, alpha: 1, size: 1.35 })],
    ghost: frame(0, 0, FIELD, 0.075, 0.02, { tone: TONE.blue }),
    row: 1,
    y: 0.355,
    thumb: 0.56,
    weight: 252,
  },
  {
    strokes: [TONE.red, TONE.gold, TONE.blue].flatMap((tone, index) => [
      arc((index - 1) * 0.21, 0, 0.073, 0.073, { tone, size: 1.2 }),
      disc((index - 1) * 0.21, 0, 0.035, { tone }),
    ]),
    row: 4,
    y: 0.62,
    thumb: 0.62,
    weight: 165,
  },
]
const BUTTON = 4
const shelfY = (row: number) => (row - (SHELF_ROWS - 1) / 2) * SHELF_PITCH

// The tip of the pointer is at 0, 0.
const pointerShape: Spot[] = [
  [0, 0],
  [0, 0.17],
  [0.039, 0.134],
  [0.066, 0.196],
  [0.094, 0.184],
  [0.068, 0.124],
  [0.12, 0.12],
  [0, 0],
]
const pointer = path(pointerShape, { tone: TONE.red, alpha: 1, size: 1.6 })

// ---------------------------------------------------------------------------
// The timing of one loop, in seconds before SPEED. Both halves pick up speed
// as they go.
// ---------------------------------------------------------------------------

// Plays the whole loop faster or slower, without changing its rhythm.
const SPEED = 1.2
const SLOW_STEP = 0.62
const FAST_STEP = 0.46
const FLY = 0.55
const ARROW = 0.32
const SCATTER = 0.16
const MOVE = 1.1
const MOVE_SPREAD = 0.35

const stepAt: number[] = []
// No arrow leads to the first step, so its dots set off at once: nobody who
// scrolls here should wait in front of an empty canvas.
let clock = -ARROW
nodes.forEach((_, index) => {
  stepAt.push(clock)
  clock += between(SLOW_STEP, FAST_STEP, index / (nodes.length - 1))
})
const FLOW_LIGHT = clock + 0.55
const FLOW_LIGHT_TIME = 1.3
const TO_SCREEN = FLOW_LIGHT + FLOW_LIGHT_TIME + 0.35

type Drag = { grab: number; drop: number }
const drags: Drag[] = []
clock = TO_SCREEN + MOVE + MOVE_SPREAD + 0.1
parts.forEach((_, index) => {
  const late = index / (parts.length - 1)
  const grab = clock + between(0.46, 0.32, late)
  const drop = grab + between(0.85, 0.46, late)
  drags.push({ grab, drop })
  clock = drop
})
const PRESS = clock + 0.55
const TO_PAIR = PRESS + 0.3
const PAIR_LIGHT = TO_PAIR + MOVE + MOVE_SPREAD - 0.1
const PAIR_LIGHT_TIME = 1.7
const PAIR_DONE = PAIR_LIGHT + PAIR_LIGHT_TIME + 0.5
const TO_CANVAS = PAIR_DONE + 1.3
const LOOP = TO_CANVAS + MOVE + MOVE_SPREAD + 0.1

const phaseAt = (time: number) => (time * SPEED) % LOOP

// 0 before something starts at `at`, 1 once it has had `length` seconds.
const doneBy = (phase: number, at: number, length: number) => smooth((phase - at) / length)

// ---------------------------------------------------------------------------
// The pointer and the parts it carries.
// ---------------------------------------------------------------------------

type Pose = { x: number; y: number; scale: number; tilt: number; lift: number }

function partPose(index: number, phase: number): Pose {
  const part = parts[index]
  const { grab, drop } = drags[index]
  const carried = doneBy(phase, grab, drop - grab)
  const lift = Math.sin(Math.PI * carried)
  // It lands with a small bounce, and the button gives way when it is pressed.
  const landed = 0.07 * swell(phase - drop + 0.06, 0.07)
  const pressed = index === BUTTON ? 0.07 * swell(phase - PRESS, 0.08) : 0
  return {
    x: between(SHELF_X, PHONE_X, carried),
    y: between(shelfY(part.row), part.y, carried) - 0.05 * lift,
    scale: between(part.thumb, 1, smooth(carried * 1.25)) + landed - pressed,
    tilt: -0.07 * lift,
    lift,
  }
}

// Where the pointer holds a part, a little off its middle so it can be seen.
function holdOf(index: number, phase: number): Spot {
  const { x, y, scale } = partPose(index, phase)
  return [x + 0.09 * scale, y + 0.015]
}

function pointerAt(phase: number): Spot {
  let from: Spot = [-0.2, 0.55]
  let left = TO_SCREEN + MOVE
  for (let index = 0; index < drags.length; index++) {
    const { grab, drop } = drags[index]
    if (phase < grab) {
      const way = doneBy(phase, left, grab - left)
      const [toX, toY] = holdOf(index, grab)
      return [between(from[0], toX, way), between(from[1], toY, way)]
    }
    if (phase < drop) return holdOf(index, phase)
    from = holdOf(index, drop + 10)
    left = drop
  }
  // The screen is complete, so press its button.
  const way = doneBy(phase, left + 0.05, PRESS - left - 0.1)
  const button: Spot = [PHONE_X + 0.12, parts[BUTTON].y + 0.01]
  return [between(from[0], button[0], way), between(from[1], button[1], way)]
}

// ---------------------------------------------------------------------------
// The dots. Each one has a place in all four pictures: the empty canvas, the
// flow, the screen being built, and the flow next to its screen.
// ---------------------------------------------------------------------------

const ROLE = { still: 0, part: 1, pointer: 2, ghost: 3, guideAcross: 4, guideDown: 5 } as const
type Role = (typeof ROLE)[keyof typeof ROLE]
// For a part, a ghost and the pointer, x and y count from its own middle or tip.
type BuildMark = Mark & { role: Role; part: number }
type Dot = {
  canvas: Spot
  flow: FlowMark
  build: BuildMark
  // Missing for the screen and its parts, which stay where they are.
  pair?: FlowMark
  late: number
}

const PHONE_WEIGHT = 235
const SHELF_WEIGHT = 46
const GHOST_WEIGHT = 34
const GUIDE_WEIGHT = 30
const POINTER_WEIGHT = 52

function layBuild(count: number): BuildMark[][] {
  const shares = shareOut(
    [
      PHONE_WEIGHT,
      SHELF_ROWS * SHELF_WEIGHT,
      ...parts.map(() => GHOST_WEIGHT),
      GUIDE_WEIGHT,
      GUIDE_WEIGHT,
      ...parts.map((part) => part.weight),
      POINTER_WEIGHT,
    ],
    count,
  )
  let next = 0
  const lay = (strokes: Stroke[], role: Role, part = 0): BuildMark[] => {
    const marks = trace(strokes, shares[next])
    next += 1
    return marks.map((mark) => ({ ...mark, role, part }))
  }
  const shelf = Array.from({ length: SHELF_ROWS }, (_, row) =>
    frame(SHELF_X, shelfY(row), SHELF_HALF_X, SHELF_HALF_Y, 0.03, { alpha: 0.4, size: 0.9 }),
  ).flat()
  const guide = { tone: TONE.red, alpha: 0.85, size: 0.95 }
  return [
    lay(phone, ROLE.still),
    lay(shelf, ROLE.still),
    parts.flatMap((part, index) =>
      lay(part.ghost ?? part.strokes, ROLE.ghost, index).map((mark) => ({
        ...mark,
        alpha: 0.3,
        size: 0.9,
      })),
    ),
    lay([line(PHONE_X - PHONE_HALF_X, 0, PHONE_X + PHONE_HALF_X, 0, guide)], ROLE.guideAcross),
    lay([line(PHONE_X, -PHONE_HALF_Y + 0.09, PHONE_X, PHONE_HALF_Y - 0.09, guide)], ROLE.guideDown),
    parts.flatMap((part, index) => lay(part.strokes, ROLE.part, index)),
    lay(pointer, ROLE.pointer),
  ]
}

// Where a dot is when the screen starts to be built.
function buildHome({ x, y, role, part }: BuildMark): Spot {
  if (role === ROLE.part || role === ROLE.ghost) {
    const { thumb, row } = parts[part]
    return [SHELF_X + x * thumb, shelfY(row) + y * thumb]
  }
  return [x, y]
}

// Puts two pictures in the same reading order, so each dot has a short way to go.
function readingOrder<T>(items: T[], spotOf: (item: T) => Spot, bands: number): T[] {
  const byRow = [...items].sort((a, b) => spotOf(a)[1] - spotOf(b)[1])
  const inBand = Math.max(1, Math.ceil(items.length / bands))
  return Array.from({ length: Math.ceil(items.length / inBand) }, (_, band) =>
    byRow.slice(band * inBand, (band + 1) * inBand).sort((a, b) => spotOf(a)[0] - spotOf(b)[0]),
  ).flat()
}
const spotOfMark = (mark: Mark): Spot => [mark.x, mark.y]

// Clockwise around a center, for a shape `aspect` times as wide as it is tall.
const byAngle = (x: number, y: number, aspect: number) => (a: Mark, b: Mark) =>
  Math.atan2(a.y - y, (a.x - x) / aspect) - Math.atan2(b.y - y, (b.x - x) / aspect)

function layCanvas(count: number): Spot[] {
  const side = Math.max(1, Math.floor(Math.sqrt(count)))
  return Array.from({ length: count }, (_, index) => {
    // The few dots that do not fill a row of their own hide under the first ones.
    const spot = index % (side * side)
    return [
      (((spot % side) + 0.5) / side) * 1.94 - 0.97,
      ((Math.floor(spot / side) + 0.5) / side) * 1.94 - 0.97,
    ]
  })
}

// The line that ties the small log in step to its screen.
function layTie(count: number): FlowMark[] {
  const step = nodes[LOG_IN]
  const x = nodeX(step, SMALL) + step.halfX * SMALL.scale + 0.03
  const y = nodeY(step, SMALL)
  const tie = line(PHONE_X - PHONE_HALF_X - 0.03, y, x, y, { tone: TONE.red, size: 1.25 })
  return trace([tie], count).map((mark, index) => ({
    ...mark,
    node: LOG_IN,
    isArrow: true,
    wait: 0,
    turn: (index + 0.5) / count,
  }))
}

function layDots(count: number): Dot[] {
  const [phoneMarks, shelf, ghosts, across, down, partMarks, pointerMarks] = layBuild(count)

  // The log in step opens into the phone, and the last step turns into the pointer.
  const flow = layFlow(count, WHOLE, 5)
  const isLogIn = (mark: FlowMark) => mark.node === LOG_IN && !mark.isArrow
  const isDone = (mark: FlowMark) => mark.node === nodes.length - 1 && !mark.isArrow
  const pointerFlow = flow.filter(isDone).slice(0, pointerMarks.length)
  const rest = flow.filter((mark) => !pointerFlow.includes(mark))
  const phoneInTurn = [...phoneMarks].sort(byAngle(PHONE_X, 0, PHONE_HALF_X / PHONE_HALF_Y))
  const step = nodes[LOG_IN]
  const aspect = step.halfX / step.halfY
  const logInTurn = rest
    .filter(isLogIn)
    .sort(byAngle(nodeX(step, WHOLE), nodeY(step, WHOLE), aspect))
  // The phone is larger, so dots from elsewhere fill the gaps between its own.
  const awayFromStep = (mark: Mark) =>
    Math.hypot(mark.x - nodeX(step, WHOLE), mark.y - nodeY(step, WHOLE))
  const others = rest
    .filter((mark) => !isLogIn(mark))
    .sort((a, b) => awayFromStep(b) - awayFromStep(a))
  const phoneFlow = phoneInTurn.map((_, index) => {
    const own = Math.floor((index * logInTurn.length) / phoneInTurn.length)
    const next = Math.floor(((index + 1) * logInTurn.length) / phoneInTurn.length)
    return (next > own ? logInTurn[own] : others.pop()) ?? logInTurn[own]
  })
  const used = new Set(phoneFlow)
  const middleFlow = readingOrder(
    rest.filter((mark) => !used.has(mark)),
    spotOfMark,
    12,
  )
  const missing = pointerMarks.length - pointerFlow.length
  const flowInOrder = [
    ...phoneFlow,
    ...middleFlow.slice(0, middleFlow.length - missing),
    ...pointerFlow,
    ...middleFlow.slice(middleFlow.length - missing),
  ]
  const buildInOrder = [
    ...phoneInTurn,
    ...readingOrder([...shelf, ...ghosts, ...across, ...down, ...partMarks], buildHome, 12),
    ...pointerMarks,
  ]

  // Everything that is neither screen nor part becomes the small flow.
  const stays = (mark: BuildMark) => mark.role === ROLE.part || phoneMarks.includes(mark)
  const leaving = readingOrder(
    buildInOrder.filter((mark) => !stays(mark)),
    buildHome,
    9,
  )
  const tieDots = Math.round(leaving.length * 0.06)
  const small = readingOrder(
    [...layFlow(leaving.length - tieDots, SMALL, 6), ...layTie(tieDots)],
    spotOfMark,
    9,
  )
  const pairOf = new Map(leaving.map((mark, index) => [mark, small[index]]))

  // Every dot leaves the empty canvas from close to where the flow needs it.
  const canvas = readingOrder(layCanvas(count), (spot) => spot, 14)
  const canvasOf = new Map(
    readingOrder(flowInOrder, spotOfMark, 14).map((mark, index) => [mark, canvas[index]]),
  )

  const random = createRandom(7)
  return buildInOrder.map((build, index) => ({
    canvas: canvasOf.get(flowInOrder[index]) ?? [0, 0],
    flow: flowInOrder[index],
    build,
    pair: pairOf.get(build),
    // The dots of the phone move as one, so the step visibly opens up.
    late: index < phoneInTurn.length ? 0 : MOVE_SPREAD * random(),
  }))
}

// ---------------------------------------------------------------------------
// The names beside the steps.
// ---------------------------------------------------------------------------

function createLabels(): Label[] {
  const whileFlow = (time: number) => 1 - doneBy(phaseAt(time), TO_SCREEN, 0.35)
  const shownWith = (node: number) => (time: number) =>
    doneBy(phaseAt(time), stepAt[node] + ARROW + FLY * 0.6, 0.4) * whileFlow(time)
  const names = nodes.map((node, index) => ({
    x: nodeX(node, WHOLE),
    y: nodeY(node, WHOLE) + (node.nameAbove ? -1 : 1) * (node.halfY + 0.075),
    text: node.name,
    alphaAt: shownWith(index),
  }))
  return [
    ...names,
    { x: -WHOLE.pitchX / 2, y: -0.05, text: 'no', alphaAt: shownWith(3) },
    { x: WHOLE.pitchX / 2, y: -0.05, text: 'yes', alphaAt: shownWith(6) },
    {
      x: PHONE_X,
      y: -PHONE_HALF_Y - 0.065,
      text: nodes[LOG_IN].name,
      alphaAt: (time) =>
        doneBy(phaseAt(time), TO_SCREEN + MOVE * 0.8, 0.4) *
        (1 - doneBy(phaseAt(time), TO_CANVAS, 0.35)),
    },
  ]
}

const CANVAS_ALPHA = 0.24
const CANVAS_SIZE = 0.8

export function createWireframe(count: number): Formation {
  const dots = layDots(count)

  // The moment on stage, worked out once per frame and shared by every dot.
  let frameTime = Number.NaN
  let phase = 0
  let poses: Pose[] = []
  let pointerX = 0
  let pointerY = 0
  let pointerScale = 1
  let guideY = 0
  let guideAlpha = 0

  function readFrame(time: number) {
    frameTime = time
    phase = phaseAt(time)
    poses = parts.map((_, index) => partPose(index, phase))
    const tip = pointerAt(phase)
    pointerX = tip[0]
    pointerY = tip[1]
    let squeeze = swell(phase - PRESS + 0.06, 0.08)
    guideAlpha = 0
    drags.forEach(({ grab, drop }, index) => {
      squeeze = Math.max(squeeze, doneBy(phase, grab - 0.1, 0.1) * (1 - doneBy(phase, drop, 0.1)))
      // The guides flash while a part slides into line.
      const near = doneBy(phase, drop - 0.2, 0.12) * (1 - doneBy(phase, drop + 0.04, 0.16))
      if (near <= guideAlpha) return
      guideAlpha = near
      guideY = parts[index].y
    })
    pointerScale = 1 - 0.14 * squeeze
  }

  // The light that runs through a finished flow, as 0 to 1 at each turn of it.
  function lightAt(turn: number, start: number, length: number): number {
    const head = ((phase - start) / length) * (LAST_TURN + 1.4) - 0.7
    return Math.exp(-(((turn - head) / 0.42) ** 2))
  }

  function placeFlow({ canvas, flow }: Dot, out: DotOut) {
    const start =
      stepAt[flow.node] + (flow.isArrow ? ARROW * flow.wait : ARROW + SCATTER * flow.wait)
    const way = doneBy(phase, start, FLY)
    const node = nodes[flow.node]
    // A step swells a little as its last dots land.
    const landing = stepAt[flow.node] + ARROW + FLY * 0.7
    const grow = flow.isArrow ? 1 : 1 + 0.12 * swell(phase - landing, 0.12)
    const centerX = nodeX(node, WHOLE)
    const centerY = nodeY(node, WHOLE)
    out.x = between(canvas[0], centerX + (flow.x - centerX) * grow, way)
    out.y = between(canvas[1], centerY + (flow.y - centerY) * grow, way)
    out.alpha = between(CANVAS_ALPHA, flow.alpha, way)
    const spark = way > 0.5 ? Math.exp(-Math.max(0, phase - start - FLY * 0.7) / 0.13) : 0
    const light = lightAt(flow.turn, FLOW_LIGHT, FLOW_LIGHT_TIME)
    out.size = between(CANVAS_SIZE, flow.size, way) + 0.6 * spark + 0.7 * light
    // The end of an arrow being drawn is red, like the pointer that comes later.
    out.tone = way < 0.5 ? TONE.ink : flow.isArrow && spark > 0.35 ? TONE.red : flow.tone
  }

  function placeBuild({ build }: Dot, out: DotOut) {
    out.x = build.x
    out.y = build.y
    out.alpha = build.alpha
    out.size = build.size
    out.tone = build.tone
    if (build.role === ROLE.part) {
      const pose = poses[build.part]
      const cos = Math.cos(pose.tilt) * pose.scale
      const sin = Math.sin(pose.tilt) * pose.scale
      out.x = pose.x + build.x * cos - build.y * sin
      out.y = pose.y + build.x * sin + build.y * cos
      out.size *= between(0.72, 1, clamp01((pose.scale - 0.5) * 2)) + 0.15 * pose.lift
    } else if (build.role === ROLE.ghost) {
      // A copy stays on the shelf: a part can be used again.
      const [x, y] = buildHome(build)
      out.x = x
      out.y = y
      out.alpha *= doneBy(phase, drags[build.part].grab + 0.1, 0.35)
    } else if (build.role === ROLE.pointer) {
      out.x = pointerX + build.x * pointerScale
      out.y = pointerY + build.y * pointerScale
    } else if (build.role === ROLE.guideAcross) {
      out.y = guideY
      out.alpha *= guideAlpha
    } else if (build.role === ROLE.guideDown) {
      out.alpha *= guideAlpha
    }
  }

  // Carries `out` on to the next picture, faded while it is on its way.
  function carry(
    out: DotOut,
    way: number,
    x: number,
    y: number,
    alpha: number,
    size: number,
    tone: Tone,
    veil: number,
  ) {
    out.x = between(out.x, x, way)
    out.y = between(out.y, y, way)
    out.alpha = between(out.alpha, alpha, way) * (1 - veil * Math.sin(Math.PI * way))
    out.size = between(out.size, size, way)
    if (way > 0.5) out.tone = tone
  }

  const target: DotOut = { x: 0, y: 0, size: 1, alpha: 1, tone: TONE.ink }

  return {
    startsOver: true,
    stillAt: (PAIR_DONE + 0.4) / SPEED,
    labels: createLabels(),
    place(index, time, out) {
      if (time !== frameTime) readFrame(time)
      const dot = dots[index]

      const toScreen = doneBy(phase, TO_SCREEN + dot.late, MOVE)
      if (toScreen < 1) placeFlow(dot, out)
      if (toScreen === 0) return
      if (toScreen < 1) {
        placeBuild(dot, target)
        const { x, y, alpha, size, tone } = target
        carry(out, toScreen, x, y, alpha, size, tone, dot.late === 0 ? 0 : 0.6)
        return
      }
      placeBuild(dot, out)

      if (dot.pair) {
        const { x, y, alpha, size, tone, turn } = dot.pair
        const toPair = doneBy(phase, TO_PAIR + dot.late, MOVE)
        const light = lightAt(turn, PAIR_LIGHT, PAIR_LIGHT_TIME)
        carry(out, toPair, x, y, alpha, size * 0.9 + 0.8 * light, tone, 0.45)
      }
      const toCanvas = doneBy(phase, TO_CANVAS + dot.late, MOVE)
      if (toCanvas === 0) return
      const [x, y] = dot.canvas
      carry(out, toCanvas, x, y, CANVAS_ALPHA, CANVAS_SIZE, TONE.ink, 0.45)
    },
  }
}
