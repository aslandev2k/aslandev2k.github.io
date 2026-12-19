import { describe, expect, it } from 'vitest'
import { dotCount, figureKeys } from '../data/content.ts'
import { type DotOut, type Formation, TONE } from './dots.ts'
import { createFormation } from './formations.ts'
import { fillGlyph } from './glyphs.ts'

function snapshot(formation: Formation, time: number, count = dotCount): DotOut[] {
  return Array.from({ length: count }, (_, index) => {
    const out: DotOut = { x: 0, y: 0, size: 1, alpha: 1, tone: TONE.ink }
    formation.place(index, time, out)
    return out
  })
}

describe('every figure', () => {
  it.each(figureKeys)('%s keeps every visible dot on the stage', (key) => {
    for (const count of [dotCount, 2400, 97]) {
      const formation = createFormation(key, count)
      for (const time of [0, 0.37, 1.9, 5.3, 7.99, 33.3, 600.123]) {
        const dots = snapshot(formation, time, count)
        expect(dots.every((dot) => Object.values(dot).every(Number.isFinite))).toBe(true)
        const seen = dots.filter((dot) => dot.alpha > 0.02)
        expect(Math.max(...seen.map((dot) => Math.abs(dot.x)))).toBeLessThanOrEqual(1.02)
        expect(Math.max(...seen.map((dot) => Math.abs(dot.y)))).toBeLessThanOrEqual(1.02)
      }
    }
  })
})

describe('the board of Product Go', () => {
  const board = createFormation('board', dotCount)
  const labelsAt = (time: number) =>
    board.labels.filter((label) => (label.alphaAt?.(time) ?? 1) > 0.5).map((label) => label.text)
  // Dots that share a height to the eye: a roadmap is made of long level rows.
  const widestRow = (dots: DotOut[], tone: number) => {
    const xs = dots.filter((dot) => dot.tone === tone && dot.y < -0.7).map((dot) => dot.x)
    return Math.max(...xs) - Math.min(...xs)
  }

  it('opens on the story map, which is also the still picture for reduced motion', () => {
    expect(board.startsOver).toBe(true)
    expect(labelsAt(0)).toEqual(['release 1', 'release 2'])
    expect(widestRow(snapshot(board, 0), TONE.blue)).toBeLessThan(0.7)
  })

  it('drags one card from the first release into the second, and moves nothing else', () => {
    const before = snapshot(board, 1.9)
    const after = snapshot(board, 4.2)
    const moved = after.filter((dot, index) => Math.abs(dot.y - before[index].y) > 0.001)
    expect(moved.length).toBeGreaterThan(dotCount * 0.03)
    expect(moved.length).toBeLessThan(dotCount * 0.05)
    expect(moved.every((dot) => dot.y > 0.275)).toBe(true)
  })

  it('becomes a roadmap, where work lights up as today reaches it', () => {
    expect(labelsAt(8.5)).toEqual(['release 1', 'release 2', 'today'])
    const strong = (time: number) =>
      snapshot(board, time).filter((dot) => dot.tone !== TONE.ink && dot.alpha > 0.9).length
    expect(widestRow(snapshot(board, 8.5), TONE.blue)).toBeGreaterThan(1.2)
    expect(strong(6.3)).toBeLessThan(strong(8.5))
    expect(strong(8.5)).toBeLessThan(strong(11.5))
  })

  it('never makes a visible dot jump, not even where the loop starts over', () => {
    let before = snapshot(board, 0)
    let longest = 0
    for (let frame = 1; frame < 32 * 60; frame++) {
      const after = snapshot(board, frame / 60)
      after.forEach((dot, index) => {
        const from = before[index]
        longest = Math.max(longest, Math.hypot(dot.x - from.x, dot.y - from.y))
      })
      before = after
    }
    expect(longest).toBeLessThan(0.08)
  })
})

describe('the run of Speedrun English', () => {
  const run = createFormation('run', dotCount)
  const wordAndCombo = (dots: DotOut[]) => dots.slice(0, Math.floor(dotCount * 0.4))

  it('shows the beaten record when motion is reduced, which draws only time 0', () => {
    for (const dot of wordAndCombo(snapshot(run, 0))) expect(dot.tone).toBe(TONE.gold)
  })

  it('starts over in blue after the record, and reaches gold again', () => {
    const golds = Array.from({ length: 24 }, (_, second) => {
      return wordAndCombo(snapshot(run, second)).filter((dot) => dot.tone === TONE.gold).length
    })
    expect(golds.slice(3, 8).every((gold) => gold === 0)).toBe(true)
    expect(golds.slice(8).some((gold) => gold > dotCount * 0.35)).toBe(true)
  })

  it('never makes a visible dot jump, not even where one run ends and the next begins', () => {
    let before = snapshot(run, 0)
    for (let frame = 1; frame < 24 * 60; frame++) {
      const after = snapshot(run, frame / 60)
      const longest = after.reduce((jump, dot, index) => {
        const from = before[index]
        if (Math.min(dot.alpha, from.alpha) < 0.05) return jump
        return Math.max(jump, Math.hypot(dot.x - from.x, dot.y - from.y))
      }, 0)
      // The fastest streak covers 0.13 in a frame, a dot sent back to the start over 1.
      expect(longest).toBeLessThan(0.2)
      before = after
    }
  })

  it('fills a letter with exactly the dots it is given', () => {
    for (const count of [0, 1, 40, 187]) expect(fillGlyph('B', count)).toHaveLength(count)
  })
})
