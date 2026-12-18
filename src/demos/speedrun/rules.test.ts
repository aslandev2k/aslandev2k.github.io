import { describe, expect, it } from 'vitest'
import { drillWords, lineSentence, lineWords, pondWords } from '../../data/speedrun.ts'
import {
  cardOf,
  type DrillState,
  drill,
  drillStart,
  isFinished,
  isTyped,
  passes,
  printsOf,
  TURNS,
  wordIndexAt,
} from './drill.ts'
import {
  answer,
  createLine,
  type Line,
  type LineEvent,
  learnerTyping,
  ROUNDS,
  step,
} from './line.ts'
import { createPond, isSpelled, litDrops, nextDrop, POND_SIZE, play, wordOf } from './pond.ts'

describe('the typing drill', () => {
  const typeWord = (state: DrillState) =>
    [...cardOf(state.turn).word].reduce((now, key) => drill(now, { type: 'key', key }), state)

  it('shows every word once in each pass, and never twice in a row', () => {
    for (let pass = 0; pass < passes.length; pass++) {
      const first = pass * drillWords.length
      const words = drillWords.map((_, place) => wordIndexAt(first + place))
      expect(new Set(words).size).toBe(drillWords.length)
    }
    for (let turn = 1; turn < TURNS; turn++) {
      expect(wordIndexAt(turn)).not.toBe(wordIndexAt(turn - 1))
    }
  })

  it('covers more and goes faster with every pass', () => {
    expect(passes[0].covers).toEqual([])
    expect(passes[passes.length - 1].covers).toEqual(['meaning', 'letters'])
    for (let pass = 1; pass < passes.length; pass++) {
      expect(passes[pass].letterMs).toBeLessThan(passes[pass - 1].letterMs)
    }
  })

  it('refuses a wrong letter and keeps what is typed', () => {
    const one = drill(drillStart, { type: 'key', key: 'H' })
    expect(one).toMatchObject({ typed: 1, slips: 0 })
    expect(drill(one, { type: 'key', key: 'x' })).toMatchObject({ typed: 1, slips: 1 })
  })

  it('prints a word once more each time it is typed', () => {
    let state = drillStart
    while (!isFinished(state)) {
      const { index, passNumber } = cardOf(state.turn)
      expect(printsOf(index, state)).toBe(passNumber)
      state = typeWord(state)
      expect(isTyped(state)).toBe(true)
      expect(printsOf(index, state)).toBe(passNumber + 1)
      state = drill(state, { type: 'next' })
    }
    for (const index of drillWords.keys()) expect(printsOf(index, state)).toBe(passes.length)
    expect(drill(state, { type: 'restart' })).toEqual(drillStart)
  })
})

describe('Hold the Line', () => {
  const FRAME = 16
  function run(line: Line, ms: number, each?: (line: Line) => void): LineEvent[] {
    const events: LineEvent[] = []
    for (let passed = 0; passed < ms; passed += FRAME) {
      events.push(...step(line, FRAME))
      each?.(line)
    }
    return events
  }
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

  it('catches every word higher and sooner each round', () => {
    const line = createLine()
    for (let guard = 0; line.sentenceAt === null && guard < 10_000; guard++) step(line, FRAME)
    expect(line.catches.map((round) => round.length)).toEqual(Array(ROUNDS).fill(lineWords.length))
    for (let round = 1; round < ROUNDS; round++) {
      const [before, now] = [line.catches[round - 1], line.catches[round]]
      expect(mean(now.map(({ ms }) => ms))).toBeLessThan(mean(before.map(({ ms }) => ms)))
      expect(mean(now.map(({ depth }) => depth))).toBeLessThan(
        mean(before.map(({ depth }) => depth)),
      )
    }
  })

  it('drops a missed word again in the same round', () => {
    const line = createLine()
    const events = run(line, 14_000)
    const missed = events.find((event) => event.kind === 'landed')
    expect(missed?.crate.round).toBe(0)
    const back = events.find(
      (event) => event.kind === 'caught' && event.crate.word === missed?.crate.word,
    )
    expect(back?.crate.round).toBe(0)
    expect(back?.crate.droppedAt).toBeGreaterThanOrEqual(missed?.crate.endedAt ?? Infinity)
  })

  it('types the whole word by the moment it is caught', () => {
    const line = createLine()
    let typed = ''
    for (let guard = 0; guard < 1000; guard++) {
      const before = learnerTyping(line)
      const [event] = step(line, FRAME)
      if (event) {
        expect(event.kind).toBe('caught')
        expect(before).toBe(lineWords[event.crate.word].word)
        return
      }
      typed = before
    }
    throw new Error(`nothing caught, last typed "${typed}"`)
  })

  it('takes a visitor to the sentence, with no Enter needed', () => {
    const line = createLine(true)
    run(line, 120_000, (now) => {
      const falling = now.crates.find((crate) => !crate.end)
      if (!falling) return
      const { word } = lineWords[falling.word]
      expect(answer(now, word.slice(0, -1))).toBeNull()
      expect(answer(now, ` ${word.toUpperCase()} `)?.kind).toBe('caught')
      expect(answer(now, 'nothing')).toBeNull()
    })
    expect(line.visitor).toBe(false)
  })

  it('goes back to the learner when nobody types', () => {
    const line = createLine(true)
    run(line, 20_000)
    expect(line.visitor).toBe(true)
    run(line, 30_000)
    expect(line.visitor).toBe(false)
  })

  it('never has the same word in the air twice', () => {
    for (const visitor of [false, true]) {
      run(createLine(visitor), 60_000, (line) => {
        const falling = line.crates.filter((crate) => !crate.end).map((crate) => crate.word)
        expect(new Set(falling).size).toBe(falling.length)
      })
    }
  })

  it('ends in a sentence that holds every word', () => {
    expect(lineSentence.flatMap((part) => part.word ?? []).sort()).toEqual(
      lineWords.map(({ word }) => word).sort(),
    )
  })
})

describe('Letter Rise', () => {
  it('always floats the letters of the word, for every word and the round after', () => {
    let pond = createPond()
    for (let turn = 0; turn < pondWords.length * 3; turn++) {
      expect(pond.drops).toHaveLength(POND_SIZE)
      expect(new Set(pond.drops.map((drop) => drop.id)).size).toBe(POND_SIZE)
      pond = play(pond, { type: 'hint' })
      expect([...litDrops(pond)]).toHaveLength(wordOf(pond).word.length)
      for (const letter of wordOf(pond).word) pond = play(pond, { type: 'letter', letter })
      expect(isSpelled(pond)).toBe(true)
      pond = play(pond, { type: 'next' })
      expect(pond.picked).toEqual([])
    }
  })

  it('refuses a letter that does not fit, and shakes that drop', () => {
    const pond = createPond()
    const wrong = pond.drops.find((drop) => drop.letter !== 'r')
    const after = play(pond, { type: 'drop', id: wrong?.id ?? -1 })
    expect(after.picked).toEqual([])
    expect(after.refused).toEqual({ id: wrong?.id, times: 1 })
    expect(play(pond, { type: 'letter', letter: 'z' }).picked).toEqual([])
  })

  it('keeps the drops that were not used where they are', () => {
    let pond = createPond()
    for (let at = 0; at < 4; at++) pond = play(pond, { type: 'drop', id: nextDrop(pond)?.id ?? -1 })
    const after = play(pond, { type: 'next' })
    for (const [at, drop] of pond.drops.entries()) {
      expect(after.drops[at].id === drop.id).toBe(!pond.picked.includes(drop.id))
    }
  })
})
