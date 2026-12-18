// Letter Rise without the picture: sixteen letters float in a sea, and the
// letters of the word are always among them. The ones a word used are replaced
// by new ones that the next word needs.
import { type SeaWord, seaWords } from '../../data/speedrun.ts'

export const SEA_SIZE = 16
const FILLERS = 'osnulcpmgbtki'

export type Drop = { id: number; letter: string }

export type Sea = {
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

export type SeaAction =
  | { type: 'letter'; letter: string }
  | { type: 'drop'; id: number }
  | { type: 'hint' }
  | { type: 'next' }

export const wordOf = (sea: Sea): SeaWord => seaWords[sea.turn % seaWords.length]
export const isSpelled = (sea: Sea) => sea.picked.length === wordOf(sea).word.length

function missingFrom(letters: string[], word: string): string[] {
  const left = [...letters]
  return [...word].filter((letter) => {
    const at = left.indexOf(letter)
    if (at < 0) return true
    left.splice(at, 1)
    return false
  })
}

// Letters a word still needs, then fillers the sea has the fewest of.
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

export function createSea(): Sea {
  const letters = refill([], SEA_SIZE, seaWords[0].word)
  const drops = letters.map((_, at) => ({ id: at, letter: letters[spread(at, SEA_SIZE)] }))
  return {
    turn: 0,
    drops,
    picked: [],
    hint: false,
    refused: { id: null, times: 0 },
    nextId: SEA_SIZE,
  }
}

function take(sea: Sea, drop: Drop | undefined): Sea {
  if (isSpelled(sea) || (drop && sea.picked.includes(drop.id))) return sea
  if (drop?.letter === wordOf(sea).word[sea.picked.length]) {
    return { ...sea, picked: [...sea.picked, drop.id] }
  }
  return { ...sea, refused: { id: drop?.id ?? null, times: sea.refused.times + 1 } }
}

export function play(sea: Sea, action: SeaAction): Sea {
  switch (action.type) {
    case 'hint':
      return { ...sea, hint: true }
    case 'drop':
      return take(
        sea,
        sea.drops.find((drop) => drop.id === action.id),
      )
    case 'letter':
      return take(
        sea,
        sea.drops.find(
          (drop) => drop.letter === action.letter.toLowerCase() && !sea.picked.includes(drop.id),
        ),
      )
    case 'next': {
      const turn = sea.turn + 1
      const kept = sea.drops.filter((drop) => !sea.picked.includes(drop.id))
      const { word } = seaWords[turn % seaWords.length]
      const fresh = refill(
        kept.map((drop) => drop.letter),
        sea.picked.length,
        word,
      )
      let used = 0
      const drops = sea.drops.map((drop) =>
        sea.picked.includes(drop.id) ? { id: sea.nextId + used, letter: fresh[used++] } : drop,
      )
      return {
        turn,
        drops,
        picked: [],
        hint: false,
        refused: { id: null, times: 0 },
        nextId: sea.nextId + used,
      }
    }
  }
}

// The drops a hint lights: one for each letter still to place.
export function litDrops(sea: Sea): Set<number> {
  const lit = new Set<number>()
  if (!sea.hint) return lit
  for (const letter of wordOf(sea).word.slice(sea.picked.length)) {
    const drop = sea.drops.find(
      (each) => each.letter === letter && !sea.picked.includes(each.id) && !lit.has(each.id),
    )
    if (drop) lit.add(drop.id)
  }
  return lit
}

// The drop that fits next, which the sea playing by itself takes.
export function nextDrop(sea: Sea): Drop | undefined {
  const wanted = wordOf(sea).word[sea.picked.length]
  return sea.drops.find((drop) => drop.letter === wanted && !sea.picked.includes(drop.id))
}
