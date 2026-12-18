// The typing drill: five words, four passes. Each pass goes faster and covers
// more of the card, and each time a word is typed it gets one more print of ink.
import { type DrillWord, drillWords } from '../../data/speedrun.ts'

export type Cover = 'meaning' | 'letters'

type Pass = {
  covers: readonly Cover[]
  label: string
  // How long the drill playing by itself looks at a card, takes for a letter,
  // and rests on a finished word.
  lookMs: number
  letterMs: number
  restMs: number
}

export const passes: readonly Pass[] = [
  { covers: [], label: 'Everything shows.', lookMs: 900, letterMs: 170, restMs: 850 },
  {
    covers: ['meaning'],
    label: 'The meaning is covered.',
    lookMs: 700,
    letterMs: 125,
    restMs: 750,
  },
  { covers: ['letters'], label: 'The word is covered.', lookMs: 600, letterMs: 90, restMs: 650 },
  {
    covers: ['meaning', 'letters'],
    label: 'Both are covered. Sound and sentence are left.',
    lookMs: 500,
    letterMs: 65,
    restMs: 600,
  },
]

export const TURNS = passes.length * drillWords.length

// Each pass walks the words with another step, so the order always changes and
// no word follows itself.
export function wordIndexAt(turn: number): number {
  const pass = Math.floor(turn / drillWords.length)
  const place = turn % drillWords.length
  return (place * (pass + 1) + pass) % drillWords.length
}

export type DrillCard = DrillWord & { index: number; pass: Pass; passNumber: number }

export function cardOf(turn: number): DrillCard {
  const passNumber = Math.floor(turn / drillWords.length)
  const index = wordIndexAt(turn)
  return { ...drillWords[index], index, pass: passes[passNumber], passNumber }
}

export type DrillState = { turn: number; typed: number; slips: number }
export type DrillAction = { type: 'key'; key: string } | { type: 'next' } | { type: 'restart' }

export const drillStart: DrillState = { turn: 0, typed: 0, slips: 0 }

export const isFinished = (state: DrillState) => state.turn >= TURNS
export const isTyped = (state: DrillState) =>
  !isFinished(state) && state.typed === cardOf(state.turn).word.length

// How many times a word has been typed to its end.
export function printsOf(index: number, state: DrillState): number {
  let prints = 0
  for (let turn = 0; turn < Math.min(state.turn, TURNS); turn++) {
    if (wordIndexAt(turn) === index) prints++
  }
  const onScreen = !isFinished(state) && wordIndexAt(state.turn) === index
  return onScreen && isTyped(state) ? prints + 1 : prints
}

export function drill(state: DrillState, action: DrillAction): DrillState {
  if (action.type === 'restart') return drillStart
  if (isFinished(state)) return state
  if (action.type === 'next') return { turn: state.turn + 1, typed: 0, slips: 0 }
  if (isTyped(state)) return state
  const wanted = cardOf(state.turn).word[state.typed]
  // A wrong letter is not taken, so the word on the card is always right.
  return action.key.toLowerCase() === wanted
    ? { ...state, typed: state.typed + 1 }
    : { ...state, slips: state.slips + 1 }
}
