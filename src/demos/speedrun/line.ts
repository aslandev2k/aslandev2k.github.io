// Hold the Line without the picture: meanings fall, and each is caught by
// typing its English word. The same four words fall round after round, faster
// every time. Time only moves when step() is called.
import { lineWords } from '../../data/speedrun.ts'

type Pace = { fallMs: number; gapMs: number }

// The learner who plays on their own catches each word at this share of its
// fall: late in the first round, almost at once in the last.
const LEARNER: (Pace & { catchAt: number })[] = [
  { fallMs: 5200, gapMs: 1500, catchAt: 0.74 },
  { fallMs: 4700, gapMs: 1200, catchAt: 0.52 },
  { fallMs: 4200, gapMs: 900, catchAt: 0.34 },
  { fallMs: 3800, gapMs: 620, catchAt: 0.17 },
]
const VISITOR: Pace[] = [
  { fallMs: 12000, gapMs: 3400 },
  { fallMs: 10000, gapMs: 2800 },
  { fallMs: 8500, gapMs: 2200 },
  { fallMs: 7000, gapMs: 1700 },
]
export const ROUNDS = LEARNER.length

const ORDERS = [
  [0, 2, 1, 3],
  [3, 1, 0, 2],
  [1, 3, 2, 0],
  [2, 0, 3, 1],
]
// Even and odd lanes take turns: a phone has room for two, so two drops in a row
// never share one.
const LANES = [
  [1, 2, 3, 0],
  [2, 1, 0, 3],
  [0, 3, 2, 1],
  [3, 0, 1, 2],
]
// The learner is a little early or late each time.
const DRIFT = [-0.04, 0.03, 0.05, -0.03]
// One word is missed in the first round, to show that it comes back.
const MISSED = { round: 0, drop: 1 }

const FIRST_DROP_MS = 700
const BETWEEN_ROUNDS_MS = 900
const KEPT_AFTER_END_MS = 1500
const SENTENCE_MS = 9000
const LEARNER_LETTER_MS = 85
// A visitor who lets this many fall in a row has left.
const IGNORED_LIMIT = 4

export type Crate = {
  key: number
  word: number
  round: number
  lane: number
  droppedAt: number
  fallMs: number
  catchAt: number | null
  end: 'caught' | 'landed' | null
  endedAt: number
}

export type LineEvent = { kind: 'caught' | 'landed'; crate: Crate }

export type Line = {
  now: number
  visitor: boolean
  round: number
  crates: Crate[]
  // Words still to drop in this round.
  queue: { word: number; lane: number }[]
  nextDropAt: number
  dropped: number
  // Every catch of each round: how long it took, and how far the word had
  // fallen, from 0 to 1.
  catches: { ms: number; depth: number }[][]
  sentenceAt: number | null
  ignored: number
  nextKey: number
}

const roundQueue = (round: number) =>
  ORDERS[round].map((word, drop) => ({ word, lane: LANES[round][drop] }))

export function createLine(visitor = false): Line {
  return {
    now: 0,
    visitor,
    round: 0,
    crates: [],
    queue: roundQueue(0),
    nextDropAt: FIRST_DROP_MS,
    dropped: 0,
    catches: Array.from({ length: ROUNDS }, () => []),
    sentenceAt: null,
    ignored: 0,
    nextKey: 0,
  }
}

const paceOf = (line: Line): Pace => (line.visitor ? VISITOR : LEARNER)[line.round]

export const depthOf = (crate: Crate, now: number) =>
  Math.min(1, ((crate.end ? crate.endedAt : now) - crate.droppedAt) / crate.fallMs)

function drop(line: Line) {
  const next = line.queue.shift()
  if (!next) return
  const { fallMs, gapMs } = paceOf(line)
  const drop = line.dropped
  const missed = line.round === MISSED.round && drop === MISSED.drop
  const share = LEARNER[line.round].catchAt + DRIFT[drop % DRIFT.length]
  line.crates.push({
    key: line.nextKey++,
    word: next.word,
    round: line.round,
    lane: next.lane,
    droppedAt: line.now,
    fallMs,
    catchAt: line.visitor || missed ? null : line.now + share * fallMs,
    end: null,
    endedAt: 0,
  })
  line.dropped++
  line.nextDropAt = line.now + gapMs
}

function close(line: Line, crate: Crate, end: 'caught' | 'landed'): LineEvent {
  crate.end = end
  crate.endedAt = line.now
  if (end === 'caught') {
    line.ignored = 0
    line.catches[crate.round].push({
      ms: line.now - crate.droppedAt,
      depth: depthOf(crate, line.now),
    })
  } else {
    // A missed word is not over: it falls again before the round ends.
    line.ignored++
    line.queue.push({ word: crate.word, lane: (crate.lane + 1) % 4 })
  }
  return { kind: end, crate }
}

export function step(line: Line, ms: number): LineEvent[] {
  line.now += ms
  if (line.sentenceAt !== null) {
    if (line.now - line.sentenceAt > SENTENCE_MS) Object.assign(line, createLine())
    return []
  }
  const events: LineEvent[] = []
  if (line.now >= line.nextDropAt) drop(line)
  for (const crate of line.crates) {
    if (crate.end) continue
    if (crate.catchAt !== null && line.now >= crate.catchAt) {
      events.push(close(line, crate, 'caught'))
    } else if (depthOf(crate, line.now) >= 1) {
      events.push(close(line, crate, 'landed'))
    }
  }
  if (line.visitor && line.ignored >= IGNORED_LIMIT) {
    Object.assign(line, createLine())
    return []
  }
  const open = line.crates.some((crate) => !crate.end)
  if (!open && line.queue.length === 0) {
    if (line.round === ROUNDS - 1) {
      line.sentenceAt = line.now
      return events
    }
    line.round++
    line.dropped = 0
    line.queue = roundQueue(line.round)
    line.nextDropAt = line.now + BETWEEN_ROUNDS_MS
  }
  line.crates = line.crates.filter(
    (crate) => !crate.end || line.now - crate.endedAt < KEPT_AFTER_END_MS,
  )
  return events
}

// The whole word has to be there. Nothing else is needed, not even Enter.
export function answer(line: Line, text: string): LineEvent | null {
  const typed = text.trim().toLowerCase()
  const crate = line.crates.find((each) => !each.end && lineWords[each.word].word === typed)
  return crate ? close(line, crate, 'caught') : null
}

// What the learner who plays on their own has typed so far.
export function learnerTyping(line: Line): string {
  const coming = line.crates
    .filter((crate) => !crate.end && crate.catchAt !== null)
    .sort((a, b) => (a.catchAt ?? 0) - (b.catchAt ?? 0))[0]
  if (!coming?.catchAt) return ''
  const { word } = lineWords[coming.word]
  // The last letter stays for a moment before the catch.
  const left = Math.floor((coming.catchAt - line.now) / LEARNER_LETTER_MS)
  return word.slice(0, Math.max(0, word.length - left))
}

// The mean time of the round being played, or of the last round with a catch.
export function reactionMs(line: Line): number | null {
  for (let round = line.round; round >= 0; round--) {
    const times = line.catches[round]
    if (times.length > 0) return times.reduce((sum, { ms }) => sum + ms, 0) / times.length
  }
  return null
}
