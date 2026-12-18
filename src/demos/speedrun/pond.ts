// Letter Rise without the picture: sixteen letters float in a pond, and the
// letters of the word are always among them. The ones a word used are replaced
// by new ones that the next word needs.
import { type PondWord, pondWords } from '../../data/speedrun.ts'

export const POND_SIZE = 16
const FILLERS = 'osnulcpmgbtki'

export type Drop = { id: number; letter: string }

export type Pond = {
  turn: number
  drops: Drop[]
  // The drops taken for the word so far, in order.
  picked: number[]
  // The right letters are lit.
  hint: boolean
  // The last drop refused, and how many were, so the same one can shake twice.
  refused: { id: number | null; times: number }
  nextId: number
}

export type PondAction =
  | { type: 'letter'; letter: string }
  | { type: 'drop'; id: number }
  | { type: 'hint' }
  | { type: 'next' }

export const wordOf = (pond: Pond): PondWord => pondWords[pond.turn % pondWords.length]
export const isSpelled = (pond: Pond) => pond.picked.length === wordOf(pond).word.length

function missingFrom(letters: string[], word: string): string[] {
  const left = [...letters]
  return [...word].filter((letter) => {
    const at = left.indexOf(letter)
    if (at < 0) return true
    left.splice(at, 1)
    return false
  })
}

// Letters a word still needs, then fillers the pond has the fewest of.
function refill(kept: string[], room: number, word: string): string[] {
  const fresh = missingFrom(kept, word).slice(0, room)
  while (fresh.length < room) {
    const all = [...kept, ...fresh]
    const count = (letter: string) => all.filter((each) => each === letter).length
    fresh.push([...FILLERS].reduce((best, letter) => (count(letter) < count(best) ? letter : best)))
  }
  return fresh
}

// Where the letters of a word go among the places to fill.
const spread = (at: number, total: number) => (at * 5 + 2) % total

export function createPond(): Pond {
  const letters = refill([], POND_SIZE, pondWords[0].word)
  const drops = letters.map((_, at) => ({ id: at, letter: letters[spread(at, POND_SIZE)] }))
  return {
    turn: 0,
    drops,
    picked: [],
    hint: false,
    refused: { id: null, times: 0 },
    nextId: POND_SIZE,
  }
}

function take(pond: Pond, drop: Drop | undefined): Pond {
  if (isSpelled(pond) || (drop && pond.picked.includes(drop.id))) return pond
  if (drop?.letter === wordOf(pond).word[pond.picked.length]) {
    return { ...pond, picked: [...pond.picked, drop.id] }
  }
  return { ...pond, refused: { id: drop?.id ?? null, times: pond.refused.times + 1 } }
}

export function play(pond: Pond, action: PondAction): Pond {
  switch (action.type) {
    case 'hint':
      return { ...pond, hint: true }
    case 'drop':
      return take(
        pond,
        pond.drops.find((drop) => drop.id === action.id),
      )
    case 'letter':
      return take(
        pond,
        pond.drops.find(
          (drop) => drop.letter === action.letter.toLowerCase() && !pond.picked.includes(drop.id),
        ),
      )
    case 'next': {
      const turn = pond.turn + 1
      const kept = pond.drops.filter((drop) => !pond.picked.includes(drop.id))
      const { word } = pondWords[turn % pondWords.length]
      const fresh = refill(
        kept.map((drop) => drop.letter),
        pond.picked.length,
        word,
      )
      let used = 0
      const drops = pond.drops.map((drop) =>
        pond.picked.includes(drop.id) ? { id: pond.nextId + used, letter: fresh[used++] } : drop,
      )
      return {
        turn,
        drops,
        picked: [],
        hint: false,
        refused: { id: null, times: 0 },
        nextId: pond.nextId + used,
      }
    }
  }
}

// The drops a hint lights: one for each letter still to place.
export function litDrops(pond: Pond): Set<number> {
  const lit = new Set<number>()
  if (!pond.hint) return lit
  for (const letter of wordOf(pond).word.slice(pond.picked.length)) {
    const drop = pond.drops.find(
      (each) => each.letter === letter && !pond.picked.includes(each.id) && !lit.has(each.id),
    )
    if (drop) lit.add(drop.id)
  }
  return lit
}

// The drop that fits next, which the pond playing by itself takes.
export function nextDrop(pond: Pond): Drop | undefined {
  const wanted = wordOf(pond).word[pond.picked.length]
  return pond.drops.find((drop) => drop.letter === wanted && !pond.picked.includes(drop.id))
}
