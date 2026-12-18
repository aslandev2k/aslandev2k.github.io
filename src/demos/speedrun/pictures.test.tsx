import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { drillWords, pondWords } from '../../data/speedrun.ts'
import { HoldTheLine } from './HoldTheLine.tsx'
import { InkDrill } from './InkDrill.tsx'
import { LetterPond } from './LetterPond.tsx'

let reducedMotion = false
let onScreen: ((seen: boolean) => void)[] = []
const spoken: string[] = []

beforeEach(() => {
  reducedMotion = false
  onScreen = []
  spoken.length = 0
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(report: (entries: object[]) => void) {
        onScreen.push((seen) => report([{ isIntersecting: seen, intersectionRatio: seen ? 1 : 0 }]))
      }
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('speechSynthesis', {
    cancel() {},
    speak: (speech: { text: string }) => spoken.push(speech.text),
  })
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = ''
      text: string
      constructor(text: string) {
        this.text = text
      }
    },
  )
  // jsdom has no canvas, and a browser without one gets the same answer.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const show = (seen = true) =>
  act(() => {
    for (const report of onScreen) report(seen)
  })
// One timer at a time, as every step of a demo sets the next one.
function wait(ms: number) {
  for (let passed = 0; passed < ms; passed += 50) act(() => vi.advanceTimersByTime(50))
}
const count = () => Number(document.querySelector('.big-count strong')?.textContent)

describe('the typing drill on the page', () => {
  const field = () => screen.getByRole('textbox')

  it('plays by itself only while it is on screen', () => {
    render(<InkDrill />)
    wait(5000)
    expect(count()).toBe(0)
    show()
    wait(8000)
    const played = count()
    expect(played).toBeGreaterThan(2)
    show(false)
    wait(8000)
    expect(count()).toBe(played)
  })

  it('runs through all twenty repeats and starts over', () => {
    render(<InkDrill />)
    show()
    while (count() < 20) wait(200)
    wait(1000)
    expect(screen.getByText('Now try to forget one.')).toBeTruthy()
    wait(4500)
    expect(count()).toBeLessThan(2)
  })

  it('stops playing when the visitor types, and takes the word from them', () => {
    render(<InkDrill />)
    show()
    fireEvent.change(field(), { target: { value: 'hope' } })
    expect(count()).toBe(1)
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
    wait(1500)
    expect(field().getAttribute('aria-label')).toContain(drillWords[1].meaning)
    wait(5000)
    expect(count()).toBe(1)
  })

  it('stays still with reduced motion', () => {
    reducedMotion = true
    render(<InkDrill />)
    show()
    wait(6000)
    expect(count()).toBe(0)
  })

  it('is silent until sound is turned on', () => {
    render(<InkDrill />)
    show()
    wait(4000)
    expect(spoken).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }))
    wait(3000)
    expect(spoken.length).toBeGreaterThan(1)
  })
})

describe('Letter Rise on the page', () => {
  const pond = () => screen.getByRole('group')

  it('lights the hint, spells the word and goes on to the next', () => {
    render(<LetterPond />)
    show()
    wait(1600)
    expect(document.querySelectorAll('[data-lit="true"]')).toHaveLength(pondWords[0].word.length)
    wait(3000)
    expect(document.querySelector('.pond-sentence')?.textContent).toBe('I read a book before bed.')
    wait(3000)
    expect(screen.getByText(pondWords[1].meaning)).toBeTruthy()
  })

  it('takes letters from the keyboard and from a press', () => {
    render(<LetterPond />)
    show()
    fireEvent.keyDown(pond(), { key: 'r' })
    fireEvent.click(screen.getAllByRole('button', { name: 'e' })[0])
    fireEvent.keyDown(pond(), { key: 'q' })
    expect(document.querySelectorAll('.pond-drop[data-picked="true"]')).toHaveLength(2)
    wait(5000)
    expect(document.querySelectorAll('.pond-drop[data-picked="true"]')).toHaveLength(2)
    fireEvent.keyDown(pond(), { key: 'a' })
    fireEvent.keyDown(pond(), { key: 'd' })
    expect(document.querySelector('.pond-sentence')?.textContent).toBe('I read a book before bed.')
  })
})

describe('Hold the Line on the page', () => {
  it('still shows its words and buttons when there is no canvas', () => {
    render(<HoldTheLine />)
    show()
    fireEvent.focus(screen.getByRole('textbox'))
    expect(screen.getByRole('button', { name: 'Play it yourself' })).toBeTruthy()
  })
})
