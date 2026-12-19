// The figure of Product Go: one plan in two views. On the story map a release is
// a row of cards. Then every card stretches into a bar, the release lines stand
// up into dates, and the map has become a roadmap.
import { type DotOut, type Formation, type Label, smooth, TONE, type Tone } from './dots.ts'

// ---------------------------------------------------------------------------
// The timing of one loop, in seconds. It opens, and rests, on the story map.
// ---------------------------------------------------------------------------

const DRAG_AT = 2.1
const DRAG = 1.5
const TO_ROADMAP = 4.3
const TO_MAP = 12
const MOVE = 1.15
// How long after the first row the last row starts to move.
const ROW_SPREAD = 0.7
const DOT_SPREAD = 0.14
const SWEEP_AT = TO_ROADMAP + 1.7
const SWEEP = 4.9
const LOOP = TO_MAP + ROW_SPREAD + DOT_SPREAD + MOVE + 1.2

// ---------------------------------------------------------------------------
// The plan itself: three goals, six steps, and the stories of two releases.
// ---------------------------------------------------------------------------

const GOAL_TONES: Tone[] = [TONE.blue, TONE.gold, TONE.red]
const COLUMNS = 6
const goalOf = (column: number) => Math.floor(column / 2)

// `start` and `length` place the bar on the roadmap, left to right in time.
type Story = { column: number; release: number; row: number; start: number; length: number }

// In roadmap order: the stories of a goal follow each other.
const stories: Story[] = [
  { column: 0, release: 0, row: 0, start: -0.52, length: 0.4 },
  { column: 1, release: 0, row: 0, start: -0.36, length: 0.5 },
  { column: 0, release: 0, row: 1, start: 0.24, length: 0.4 },
  { column: 1, release: 1, row: 0, start: 0.34, length: 0.46 },
  { column: 2, release: 0, row: 0, start: -0.44, length: 0.44 },
  { column: 3, release: 0, row: 0, start: -0.3, length: 0.48 },
  { column: 3, release: 0, row: 1, start: -0.18, length: 0.38 },
  { column: 2, release: 1, row: 0, start: 0.26, length: 0.42 },
  { column: 3, release: 1, row: 0, start: 0.4, length: 0.48 },
  { column: 4, release: 0, row: 0, start: -0.34, length: 0.42 },
  { column: 5, release: 0, row: 0, start: -0.2, length: 0.4 },
  { column: 4, release: 1, row: 0, start: 0.24, length: 0.4 },
  { column: 5, release: 1, row: 0, start: 0.36, length: 0.46 },
  { column: 4, release: 1, row: 1, start: 0.46, length: 0.44 },
]
// This story does not fit the first release, so it is dragged into the second.
const DRAGGED = 2
// Pairs of stories where the second one waits for the first.
const waits: [first: number, next: number][] = [
  [1, 2],
  [4, 7],
  [6, 8],
  [9, 11],
  [10, 12],
]

// ---------------------------------------------------------------------------
// Where things sit on the story map.
// ---------------------------------------------------------------------------

const CARD_WIDTH = 0.27
const CARD_HEIGHT = 0.22
const PITCH_X = 0.33
const PITCH_Y = 0.27
const GOAL_Y = -0.96
const GOAL_HEIGHT = 0.15
const STEP_Y = -0.74
const RELEASE_Y = [-0.415, 0.275]
const RELEASE_GAP = 0.085
const cardLeft = (column: number) => (column - (COLUMNS - 1) / 2) * PITCH_X - CARD_WIDTH / 2
const cardTop = (release: number, row: number) => RELEASE_Y[release] + RELEASE_GAP + row * PITCH_Y

// ---------------------------------------------------------------------------
// Where things sit on the roadmap.
// ---------------------------------------------------------------------------

const ROW_PITCH = 0.094
const GOAL_GAP = 0.045
const FIRST_ROW_Y = -0.76
const NAME_LEFT = -0.97
const TIME_LEFT = -0.56
const TIME_RIGHT = 0.96
const RELEASE_X = [0.215, 0.915]
const CHART_TOP = -0.86
const CHART_BOTTOM = 0.89
const BAR_PITCH = 0.026
const BAR_ROWS = 3

const goalRowY: number[] = []
const storyRowY: number[] = []
let rowCursor = FIRST_ROW_Y
GOAL_TONES.forEach((_, goal) => {
  goalRowY.push(rowCursor)
  rowCursor += ROW_PITCH
  for (const story of stories) {
    if (goalOf(story.column) !== goal) continue
    storyRowY.push(rowCursor)
    rowCursor += ROW_PITCH
  }
  rowCursor += GOAL_GAP
})

// ---------------------------------------------------------------------------
// Marks: a shape is a list of strokes, spent on exactly `count` dots.
// ---------------------------------------------------------------------------

// What a dot does while the roadmap is on stage.
const ROLE = { still: 0, work: 1, today: 2, release: 3 } as const
type Role = (typeof ROLE)[keyof typeof ROLE]
type Look = { tone: Tone; alpha: number; size: number; role: Role }
type Mark = Look & { x: number; y: number }
type Stroke = Partial<Look> & { weight: number; at: (turn: number) => [x: number, y: number] }

const PLAIN: Look = { tone: TONE.ink, alpha: 0.85, size: 1.1, role: ROLE.still }

function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  look: Partial<Look>,
  density = 1,
): Stroke {
  return {
    ...look,
    weight: Math.hypot(x2 - x1, y2 - y1) * density,
    at: (turn) => [x1 + (x2 - x1) * turn, y1 + (y2 - y1) * turn],
  }
}

function trace(strokes: Stroke[], count: number): Mark[] {
  const total = strokes.reduce((sum, stroke) => sum + stroke.weight, 0)
  const marks: Mark[] = []
  let soFar = 0
  for (const { weight, at, ...look } of strokes) {
    soFar += weight
    const share = Math.round((count * soFar) / total) - marks.length
    for (let step = 0; step < share; step++) {
      const [x, y] = at((step + 0.5) / share)
      marks.push({ ...PLAIN, ...look, x, y })
    }
  }
  return marks
}

// Left to right, so a card stretches into a bar without its dots crossing.
const byColumn = (a: Mark, b: Mark) => a.x - b.x || a.y - b.y

function block(
  x: number,
  y: number,
  width: number,
  height: number,
  rows: number,
  count: number,
  look: Partial<Look>,
): Mark[] {
  const columns = Math.max(1, Math.floor(count / rows))
  // Dots left over after the last full column hide under the first ones, so
  // the block never ends in a ragged edge.
  const spots = columns * rows
  return Array.from({ length: count }, (_, index) => ({
    ...PLAIN,
    ...look,
    x: x + ((Math.floor((index % spots) / rows) + 0.5) / columns) * width,
    y: y + ((((index % spots) % rows) + 0.5) / rows) * height,
  })).sort(byColumn)
}

// A card: a strip in the color of its goal, two lines of text and a status.
function card(left: number, top: number, tone: Tone, seed: number, isStep: boolean): Stroke[] {
  const right = left + CARD_WIDTH
  const bottom = top + CARD_HEIGHT
  const edge = { alpha: 0.34, size: 0.85 }
  const text = { alpha: 0.9, size: 1.05 }
  const textLeft = left + 0.04
  const strip = { tone, alpha: 1, size: 1.4 }
  return [
    line(left, bottom, left, top, strip, 1.5),
    line(left + 0.02, top, right, top, edge, 0.75),
    line(right, top, right, bottom, edge, 0.75),
    // A step is underlined in the color of the goal it belongs to.
    line(right, bottom, left + 0.02, bottom, isStep ? strip : edge, isStep ? 1.3 : 0.75),
    line(textLeft, top + 0.055, textLeft + 0.14 + 0.02 * (seed % 3), top + 0.055, text, 1.35),
    line(textLeft, top + 0.1, textLeft + 0.07 + 0.025 * ((seed * 2) % 4), top + 0.1, text, 1.35),
    line(textLeft, bottom - 0.052, textLeft + 0.075, bottom - 0.052, strip, 1.5),
  ]
}

function bar(start: number, length: number, rowY: number, count: number, tone: Tone, size: number) {
  const height = BAR_ROWS * 0.0205
  return block(start, rowY - height / 2, length, height, BAR_ROWS, count, {
    tone,
    size,
    role: ROLE.work,
  })
}

// The curve from the end of one bar to the start of the bar that waits for it.
function waitCurve(first: number, next: number): Stroke {
  const x1 = stories[first].start + stories[first].length + 0.012
  const x2 = stories[next].start - 0.012
  const y1 = storyRowY[first]
  const y2 = storyRowY[next]
  const bend = 0.09
  return {
    alpha: 0.8,
    size: 0.85,
    role: ROLE.work,
    weight: (Math.abs(x2 - x1) + Math.abs(y2 - y1)) * 0.9,
    at(turn) {
      const rest = 1 - turn
      const a = rest ** 3
      const b = 3 * rest * rest * turn
      const c = 3 * rest * turn * turn
      const d = turn ** 3
      return [a * x1 + b * (x1 + bend) + c * (x2 - bend) + d * x2, (a + b) * y1 + (c + d) * y2]
    },
  }
}

// What the roadmap has and the map does not: time, today, and who waits for whom.
function chartStrokes(): Stroke[] {
  return [
    line(TIME_LEFT, CHART_TOP, TIME_RIGHT, CHART_TOP, { alpha: 0.45, size: 0.9 }, 0.8),
    line(
      TIME_LEFT - 0.03,
      CHART_TOP,
      TIME_LEFT - 0.03,
      CHART_BOTTOM,
      { alpha: 0.3, size: 0.85 },
      0.7,
    ),
    ...goalRowY.map((y) => line(NAME_LEFT, y, NAME_LEFT + 0.3, y, { alpha: 1, size: 1.4 }, 1.6)),
    ...waits.map(([first, next]) => waitCurve(first, next)),
    // Drawn at x = 0, and carried to the day it is.
    line(0, CHART_TOP, 0, CHART_BOTTOM, { alpha: 1, size: 1.5, role: ROLE.today }, 1.2),
  ]
}

const GOAL_WEIGHT = 120
const STEP_WEIGHT = 60
const STORY_WEIGHT = 73
const RELEASE_WEIGHT = 46

// A group of dots that moves as one: where it is on the map and on the roadmap.
// A group that is `veiled` fades while it travels, so the cards stay in front.
type Item = { from: Mark[]; to: Mark[]; delay: number; veiled?: boolean }

function layItems(count: number): Item[] {
  const total =
    GOAL_TONES.length * GOAL_WEIGHT +
    COLUMNS * STEP_WEIGHT +
    stories.length * STORY_WEIGHT +
    RELEASE_Y.length * RELEASE_WEIGHT
  let weightSoFar = 0
  let dotsSoFar = 0
  const take = (weight: number) => {
    weightSoFar += weight
    const dots = Math.round((count * weightSoFar) / total) - dotsSoFar
    dotsSoFar += dots
    return dots
  }
  const delayOf = (rowY: number) =>
    (ROW_SPREAD * (rowY - FIRST_ROW_Y)) / (rowCursor - GOAL_GAP - ROW_PITCH - FIRST_ROW_Y)

  const storyItems = stories.map((story, index): Item => {
    const dots = take(STORY_WEIGHT)
    const tone = GOAL_TONES[goalOf(story.column)]
    const rowY = storyRowY[index]
    // The bar takes what its length needs, the name of the row takes the rest.
    const inBar = Math.min(
      Math.round(dots * 0.85),
      Math.round((BAR_ROWS * story.length * dots) / (STORY_WEIGHT * BAR_PITCH)),
    )
    const nameLength = 0.15 + 0.03 * ((index * 2) % 4)
    const name = line(NAME_LEFT + 0.06, rowY, NAME_LEFT + 0.06 + nameLength, rowY, { alpha: 0.6 })
    return {
      from: trace(
        card(cardLeft(story.column), cardTop(story.release, story.row), tone, index, false),
        dots,
      ).sort(byColumn),
      to: [
        ...trace([name], dots - inBar),
        ...bar(story.start, story.length, rowY, inBar, tone, 1.35),
      ],
      delay: delayOf(rowY),
    }
  })

  const goalItems = GOAL_TONES.map((tone, goal): Item => {
    const dots = take(GOAL_WEIGHT)
    const own = stories.filter((story) => goalOf(story.column) === goal)
    const start = Math.min(...own.map((story) => story.start))
    const end = Math.max(...own.map((story) => story.start + story.length))
    const look = { tone, alpha: 1, size: 1.35 }
    return {
      from: block(cardLeft(goal * 2), GOAL_Y, CARD_WIDTH, GOAL_HEIGHT, 8, dots, look),
      to: bar(start, end - start, goalRowY[goal], dots, tone, 1.65),
      delay: delayOf(goalRowY[goal]),
    }
  })

  const releaseItems = RELEASE_Y.map((y, release): Item => {
    const dots = take(RELEASE_WEIGHT)
    const x = RELEASE_X[release]
    const look = { alpha: 0.6, size: 1.05, role: ROLE.release }
    return {
      from: trace([line(-0.62, y, cardLeft(COLUMNS - 1) + CARD_WIDTH, y, look)], dots),
      to: trace([line(x, CHART_BOTTOM, x, CHART_TOP - 0.05, look)], dots),
      delay: ROW_SPREAD * 0.4,
    }
  })

  // The steps become the chart the bars hang on.
  const stepDots = take(COLUMNS * STEP_WEIGHT)
  const steps = Array.from({ length: COLUMNS }, (_, column) =>
    card(cardLeft(column), STEP_Y, GOAL_TONES[goalOf(column)], column + 1, true),
  )
  const stepItem: Item = {
    from: trace(steps.flat(), stepDots),
    to: trace(chartStrokes(), stepDots),
    delay: 0,
    veiled: true,
  }
  return [...storyItems, ...goalItems, ...releaseItems, stepItem]
}

const between = (from: number, to: number, progress: number) => from + (to - from) * progress
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

// 0 on the story map, 1 on the roadmap, for something that starts `delay` late.
function turnAt(phase: number, delay: number): number {
  return clamp01((phase - TO_ROADMAP - delay) / MOVE) - clamp01((phase - TO_MAP - delay) / MOVE)
}

function todayAt(phase: number): number {
  const along = clamp01((phase - SWEEP_AT) / SWEEP)
  // Nearly steady, with a soft start and stop.
  return between(TIME_LEFT + 0.015, TIME_RIGHT - 0.01, between(along, smooth(along), 0.6))
}

const phaseAt = (time: number) => time % LOOP

// 1 while the dragged card is in the air, 0 while it lies on the map.
function liftAt(phase: number): number {
  const drag = clamp01((phase - DRAG_AT) / DRAG)
  return smooth(drag / 0.2) * (1 - smooth((drag - 0.8) / 0.2))
}

function createLabels(): Label[] {
  const onMap = (time: number) => 1 - smooth(turnAt(phaseAt(time), 0) * 2)
  const onRoadmap = (time: number) => smooth(turnAt(phaseAt(time), ROW_SPREAD) * 2 - 1)
  return [
    ...RELEASE_Y.map((y, release) => ({
      x: -0.82,
      y,
      text: `release ${release + 1}`,
      // The dragged card crosses the second label, which makes way for it.
      alphaAt: (time: number) =>
        onMap(time) * (release === stories[DRAGGED].release ? 1 : 1 - liftAt(phaseAt(time))),
    })),
    ...RELEASE_X.map((x, release) => ({
      x,
      y: CHART_TOP - 0.11,
      text: `release ${release + 1}`,
      alphaAt: onRoadmap,
    })),
    {
      x: 0,
      y: CHART_BOTTOM + 0.07,
      text: 'today',
      alphaAt: onRoadmap,
      xAt: (time) => todayAt(phaseAt(time)),
    },
  ]
}

export function createBoard(count: number): Formation {
  const items = layItems(count)
  const dots = items.flatMap((item, itemIndex) =>
    item.from.map((from, index) => ({
      from,
      to: item.to[index],
      item: itemIndex,
      veil: item.veiled ? 0.85 : 0,
      delay: item.delay + (DOT_SPREAD * index) / item.from.length,
    })),
  )

  const draggedStory = stories[DRAGGED]
  const dragDistance = cardTop(1, 0) - cardTop(draggedStory.release, draggedStory.row)
  const dragCenterX = cardLeft(draggedStory.column) + CARD_WIDTH / 2
  const dragCenterY = cardTop(draggedStory.release, draggedStory.row) + CARD_HEIGHT / 2

  // The moment on stage, worked out once per frame and shared by every dot.
  let frameTime = Number.NaN
  let phase = 0
  let today = 0
  let dragged = 0
  let lift = 0

  function readFrame(time: number) {
    frameTime = time
    phase = phaseAt(time)
    today = todayAt(phase)
    const drag = clamp01((phase - DRAG_AT) / DRAG)
    // While the roadmap is up the card goes back unseen, ready for the next loop.
    dragged = phase < SWEEP_AT + SWEEP ? smooth((drag - 0.2) / 0.6) : 0
    lift = liftAt(phase)
  }

  function placeOnMap(mark: Mark, item: number, out: DotOut) {
    out.x = mark.x
    out.y = mark.y
    out.size = mark.size
    if (item !== DRAGGED) return
    const tilt = 0.09 * lift
    const grow = 1 + 0.1 * lift
    const armX = (mark.x - dragCenterX) * grow
    const armY = (mark.y - dragCenterY) * grow
    out.x = dragCenterX + armX * Math.cos(tilt) - armY * Math.sin(tilt) + 0.03 * lift
    out.y = dragCenterY + armX * Math.sin(tilt) + armY * Math.cos(tilt) + dragDistance * dragged
    out.size = mark.size + 0.35 * lift
  }

  return {
    startsOver: true,
    labels: createLabels(),
    place(index, time, out) {
      if (time !== frameTime) readFrame(time)
      const { from, to, item, veil, delay } = dots[index]
      placeOnMap(from, item, out)
      out.alpha = from.alpha
      out.tone = from.tone
      const turn = turnAt(phase, delay)
      if (turn === 0) return

      let toX = to.x
      let toAlpha = to.alpha
      let toSize = to.size
      if (to.role === ROLE.today) {
        toX = today
      } else if (to.role === ROLE.work) {
        // Work lights up as its day comes.
        const reached = smooth((today - to.x) / 0.05 + 0.5)
        toAlpha *= between(0.34, 1.15, reached)
        toSize += 0.55 * reached * Math.exp(-Math.max(0, today - to.x) / 0.05)
      } else if (to.role === ROLE.release) {
        // A release lands on its date with a short pulse.
        const past = today - to.x
        if (past > 0) toSize += 0.9 * Math.exp(-past / 0.06)
      }

      // A card drops into its row first, then stretches out along the time.
      const down = smooth(turn * 1.55)
      const across = smooth(turn * 1.55 - 0.55)
      out.x = between(out.x, toX, to.role === ROLE.release ? down : across)
      out.y = between(out.y, to.y, down)
      out.alpha = between(out.alpha, Math.min(1, toAlpha), smooth(turn))
      out.alpha *= 1 - veil * Math.sin(Math.PI * turn)
      out.size = between(out.size, toSize, smooth(turn))
      if (turn > 0.5) out.tone = to.tone
    },
  }
}
