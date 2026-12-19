import { describe, expect, it } from 'vitest'
import { awards, dotCount, figureKeys } from '../data/content.ts'
import { type DotOut, type Formation, TONE } from './dots.ts'
import { createFormation } from './formations.ts'
import { fillGlyph } from './glyphs.ts'
import { linesOf } from './medals.ts'
import { lightRelief } from './relief.ts'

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

describe('the hub of the account platform', () => {
  const hub = createFormation('hub', dotCount)
  const spoken = (time: number) =>
    hub.labels.filter((label) => label.alphaAt && label.alphaAt(time) > 0.5)
  // The dots of TaskFord's messages in one color, out in the open between the circles.
  const inFlight = (time: number, tone: number) =>
    snapshot(hub, time).flatMap((dot, index) =>
      dot.tone === tone && dot.size > 1.3 && dot.x < -0.1 && dot.y > -0.08 && dot.y < 0.27
        ? [{ index, y: dot.y }]
        : [],
    )

  it('shows a request and an answer crossing when motion is reduced', () => {
    const still = hub.stillAt ?? 0
    expect(spoken(still).map(({ text }) => text)).toEqual(['sign in', 'role given'])
    expect(inFlight(still, TONE.ink).length).toBeGreaterThan(40)
    expect(inFlight(still, TONE.blue).length).toBeGreaterThan(10)
  })

  it('carries a request up and the answer back down on the same dots', () => {
    const asked = inFlight(1.95, TONE.ink)
    const answered = inFlight(3.65, TONE.blue)
    const sent = new Set(asked.map(({ index }) => index))
    expect(answered.filter(({ index }) => sent.has(index)).length).toBeGreaterThan(40)
    const afterAsk = snapshot(hub, 2)
    expect(asked.every(({ index, y }) => afterAsk[index].y < y)).toBe(true)
    const afterAnswer = snapshot(hub, 3.7)
    expect(answered.every(({ index, y }) => afterAnswer[index].y > y)).toBe(true)
  })

  it('lights a product up only once its answer has arrived', () => {
    const lit = (time: number) =>
      snapshot(hub, time).filter(
        (dot) => dot.tone === TONE.blue && Math.hypot(dot.x + 0.6, dot.y - 0.52) < 0.24,
      ).length
    expect(lit(1.9)).toBe(0)
    expect(lit(3.2)).toBeGreaterThan(dotCount * 0.2)
  })

  it('opens with a sign-in on both sides', () => {
    expect(spoken(2).map(({ text }) => text)).toContain('sign in')
    expect(spoken(3).map(({ text }) => text)).toContain('Google sign-in')
  })

  it('has each product ask three times in 6.2 seconds, and say everything in the end', () => {
    const texts = hub.labels.filter((label) => label.alphaAt).map(({ text }) => text)
    const everything = new Set(texts)
    expect(Math.max(...texts.map((text) => text.length))).toBeLessThan(15)
    for (const align of ['left', 'right']) {
      const heardFor = (seconds: number) => {
        const heard: string[] = []
        for (let time = 0; time < seconds; time += 0.05) {
          const before = spoken(time - 0.05)
          const fresh = spoken(time).filter((label) => !before.includes(label))
          heard.push(...fresh.filter((label) => label.align === align).map(({ text }) => text))
        }
        return heard
      }
      // Three requests and three answers.
      expect(heardFor(6.2)).toHaveLength(6)
      expect(new Set(heardFor((6.2 / 3) * (texts.length / 4)))).toEqual(everything)
    }
  })

  it('never makes a dot jump, not even where an exchange starts over', () => {
    let before = snapshot(hub, 0)
    let longest = 0
    for (let frame = 1; frame < 20 * 60; frame++) {
      const after = snapshot(hub, frame / 60)
      after.forEach((dot, index) => {
        const from = before[index]
        longest = Math.max(longest, Math.hypot(dot.x - from.x, dot.y - from.y))
      })
      before = after
    }
    expect(longest).toBeLessThan(0.05)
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

describe('the wireframe of Mocky', () => {
  const wireframe = createFormation('wireframe', dotCount)
  const labelsAt = (time: number) =>
    wireframe.labels.filter((label) => (label.alphaAt?.(time) ?? 1) > 0.5).map(({ text }) => text)
  // The empty canvas is the only thing drawn this faintly and this small.
  const onCanvas = (time: number) =>
    snapshot(wireframe, time).filter((dot) => dot.alpha < 0.25 && dot.size < 0.81).length
  const onPhone = (time: number) =>
    snapshot(wireframe, time).filter(
      (dot) => dot.alpha > 0.5 && dot.x > 0.08 && dot.x < 0.88 && Math.abs(dot.y) < 0.8,
    ).length

  it('starts on an empty canvas when it takes the stage', () => {
    expect(wireframe.startsOver).toBe(true)
    expect(labelsAt(0)).toEqual([])
    expect(onCanvas(0)).toBe(dotCount)
  })

  it('draws the flow one step at a time, until the canvas is used up', () => {
    const counts = Array.from({ length: 17 }, (_, step) => labelsAt(step * 0.3).length)
    counts.slice(1).forEach((count, index) => {
      expect(count - counts[index]).toBeGreaterThanOrEqual(0)
      // A step brings its own name, and at a fork also its yes or no.
      expect(count - counts[index]).toBeLessThanOrEqual(2)
    })
    expect(labelsAt(4.9)).toHaveLength(10)
    expect(onCanvas(4.9)).toBe(0)
  })

  it('has its first step up within a second, so nobody waits at an empty canvas', () => {
    expect(labelsAt(0.8)).toEqual(['visitor'])
  })

  it('then fills the phone with one part after another', () => {
    const filled = [6.5, 7.9, 8.7, 9.6, 10.3, 11, 11.8].map(onPhone)
    expect(filled[0]).toBe(0)
    filled.slice(1).forEach((dots, index) => {
      expect(dots).toBeGreaterThan(filled[index])
    })
    expect(labelsAt(11.6)).toEqual(['log in'])
  })

  it('shows the flow and the finished screen together when motion is reduced', () => {
    const still = wireframe.stillAt ?? 0
    expect(onPhone(still)).toBeGreaterThan(dotCount * 0.5)
    const left = snapshot(wireframe, still).filter((dot) => dot.x < 0)
    expect(left.length).toBeGreaterThan(dotCount * 0.25)
    expect(left.every((dot) => dot.alpha > 0.5)).toBe(true)
  })

  it('never makes a visible dot jump, not even where the loop starts over', () => {
    let before = snapshot(wireframe, 0)
    let longest = 0
    for (let frame = 1; frame < 48 * 60; frame++) {
      const after = snapshot(wireframe, frame / 60)
      after.forEach((dot, index) => {
        const from = before[index]
        if (Math.min(dot.alpha, from.alpha) < 0.05) return
        longest = Math.max(longest, Math.hypot(dot.x - from.x, dot.y - from.y))
      })
      before = after
    }
    // The pointer on its way back to the shelf is the fastest thing on stage.
    expect(longest).toBeLessThan(0.13)
  })
})

describe('the medals', () => {
  const medals = createFormation('medals', dotCount)
  const metal = { shade: '#000000', base: '#808080', shine: '#c0c0c0', glare: '#ffffff' }

  it('names the contest of every award, and dates each medal', () => {
    expect(new Set(awards.map(({ shortName }) => shortName.join(' ')))).toEqual(
      new Set(['ICPC Asia', 'VNOI', 'Olympic 30/4']),
    )
    expect(medals.labels.map(({ text }) => text)).toEqual(awards.map(({ year }) => year))
  })

  it('gives each medal the color of its own metal, and no other', () => {
    const tones = { gold: TONE.medalGold, second: TONE.medalSilver, consolation: TONE.medalPink }
    const dots = snapshot(medals, 0).filter((dot) => dot.tone !== TONE.blue)
    awards.forEach(({ rank }, index) => {
      const { x, y } = medals.labels[index]
      const coin = dots.filter((dot) => dot.y < y && dot.y > y - 0.7 && Math.abs(dot.x - x) < 0.2)
      expect(new Set(coin.map((dot) => dot.tone))).toEqual(new Set([tones[rank]]))
    })
  })

  it('stacks the lines of a name inside the coin without letting them touch', () => {
    // Average letter width in Fraunces 600, measured with measureText in Chromium.
    const letter: Record<string, number> = {
      ICPC: 0.628,
      Asia: 0.524,
      VNOI: 0.674,
      Olympic: 0.587,
      '30/4': 0.591,
    }
    for (const { shortName } of awards) {
      const lines = linesOf(shortName)
      expect(lines.map(({ text }) => text)).toEqual(shortName)
      lines.forEach(({ text, y, size }, index) => {
        const corner = Math.hypot(
          (text.length * letter[text] * size) / 2,
          Math.abs(y) + size * 0.35,
        )
        expect(corner).toBeLessThan(0.95)
        if (index === 0) return
        const above = lines[index - 1]
        expect(y - size * 0.35 - (above.y + above.size * 0.35)).toBeGreaterThan(0.15)
      })
    }
  })

  it('raises the metal: lit toward the upper left, with a shadow to the lower right', () => {
    const side = 60
    const raised = new Float32Array(side * side)
    for (let y = 20; y < 40; y++) raised.fill(1, y * side + 20, y * side + 40)
    const pixels = lightRelief(raised, side, 2, metal)
    const at = (x: number, y: number) => [
      ...pixels.slice((y * side + x) * 4, (y * side + x) * 4 + 4),
    ]
    expect(at(21, 30)[0]).toBeGreaterThan(at(38, 30)[0])
    expect(at(30, 21)[0]).toBeGreaterThan(at(30, 38)[0])
    expect(at(42, 42)[0]).toBe(0)
    expect(at(42, 42)[3]).toBeGreaterThan(60)
    expect(at(17, 17)[3]).toBeLessThan(5)
    expect(at(5, 5)[3]).toBe(0)
  })
})
