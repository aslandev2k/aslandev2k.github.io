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
