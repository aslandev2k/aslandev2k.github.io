import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { blockIds, personas } from '../../data/personas.ts'
import { PersonaStudio } from './PersonaStudio.tsx'

let reducedMotion = true
let showOnScreen: (() => void)[] = []
let pageErrors: unknown[] = []

const SHEET = { left: 300, top: 100, width: 600, height: 460 }

beforeEach(() => {
  reducedMotion = true
  showOnScreen = []
  pageErrors = []
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(report: (entries: object[]) => void) {
        showOnScreen.push(() => report([{ isIntersecting: true, intersectionRatio: 1 }]))
      }
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const { left, top, width, height } = this.hasAttribute('data-sheet')
      ? SHEET
      : { left: 0, top: 0, width: 10, height: 10 }
    return new DOMRect(left, top, width, height)
  })
  vi.spyOn(console, 'error').mockImplementation((...args) => pageErrors.push(args))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  expect(pageErrors).toEqual([])
})

const piece = (name: string) => screen.getByRole('button', { name })
const blocksOnPage = () =>
  [...document.querySelectorAll('[data-block]')].map((block) => block.getAttribute('data-block'))
const storiesDone = () => document.querySelectorAll('[data-story][data-done="true"]').length
const changesOnPhone = () =>
  screen.getByRole('img', { name: /grocery app/ }).getAttribute('aria-label')

function dragTo(element: Element, x: number, y: number) {
  fireEvent.pointerDown(element, { button: 0, clientX: 5, clientY: 5 })
  fireEvent.pointerMove(window, { clientX: 60, clientY: 60 })
  fireEvent.pointerMove(window, { clientX: x, clientY: y })
  fireEvent.pointerUp(window, { clientX: x, clientY: y })
  // The browser sends this click after a real drag.
  fireEvent.click(element)
}

describe('building a persona by hand', () => {
  it('opens finished when the visitor prefers less motion', () => {
    render(<PersonaStudio />)
    expect(blocksOnPage()).toHaveLength(blockIds.length)
    expect(storiesDone()).toBe(4)
    expect(screen.getByText('Mrs. Lan is ready. 4 stories written.')).toBeTruthy()
  })

  it('takes a story and its change to the app away with its piece', () => {
    render(<PersonaStudio />)
    fireEvent.click(screen.getByRole('button', { name: 'Take Frustrations off the page' }))
    expect(storiesDone()).toBe(3)
    expect(changesOnPhone()).toContain('3 of 4')
    expect(document.querySelector('.phone')?.getAttribute('data-large-text')).toBe('false')

    fireEvent.click(piece('Frustrations'))
    expect(storiesDone()).toBe(4)
    expect(document.querySelector('.phone')?.getAttribute('data-large-text')).toBe('true')
  })

  it('drops a dragged piece on the page once, and off the page removes it', () => {
    render(<PersonaStudio />)
    fireEvent.click(piece('Goals'))
    expect(blocksOnPage()).not.toContain('goals')

    dragTo(piece('Goals'), 600, 300)
    expect(blocksOnPage()).toContain('goals')
    expect(storiesDone()).toBe(4)

    const goals = document.querySelector('[data-block="goals"]')
    if (!goals) throw new Error('goals is missing')
    dragTo(goals, 5, 900)
    expect(blocksOnPage()).not.toContain('goals')
  })

  it('moves a block to where it is dropped', () => {
    render(<PersonaStudio />)
    // Looked up again each time: a block dragged off the page is a new element when it returns.
    const about = () => {
      const block = document.querySelector<HTMLElement>('[data-block="about"]')
      if (!block) throw new Error('about is missing')
      return block
    }
    const before = about().style.left + about().style.top
    dragTo(about(), SHEET.left + 500, SHEET.top + 420)
    expect(about().style.left + about().style.top).not.toBe(before)
    expect(about().style.left).toBe('calc(var(--u) * 40)')
    expect(blocksOnPage()).toHaveLength(blockIds.length)
  })

  it('repaints the poster', () => {
    const { container } = render(<PersonaStudio />)
    fireEvent.click(screen.getByRole('button', { name: 'Night colors' }))
    const studio = container.querySelector<HTMLElement>('.studio')
    expect(studio?.style.getPropertyValue('--sheet-background')).toBe('#1b1a17')
  })

  it.each(personas)('tells the story of $name', (persona) => {
    render(<PersonaStudio />)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${persona.name}, `) }))
    expect(storiesDone()).toBe(persona.stories.length)
    expect(changesOnPhone()).toContain(`4 of 4 changes made for ${persona.name}`)
    for (const story of persona.stories) expect(screen.getByText(story.want)).toBeTruthy()
  })
})

describe('playing by itself', () => {
  beforeEach(() => {
    reducedMotion = false
    vi.useFakeTimers()
  })

  async function pass(ms: number) {
    await act(() => vi.advanceTimersByTimeAsync(ms))
  }

  it('waits to be seen, builds the whole persona, meets everyone, then stops', async () => {
    render(<PersonaStudio />)
    await pass(5000)
    expect(blocksOnPage()).toHaveLength(0)

    act(() => {
      for (const show of showOnScreen) show()
    })
    await pass(1800)
    expect(blocksOnPage()).toEqual(['photo'])
    await pass(11000)
    expect(blocksOnPage()).toHaveLength(blockIds.length)
    expect(storiesDone()).toBe(4)

    await pass(40000)
    expect(document.querySelector('.autopilot')).toBeNull()
    expect(screen.getByText('Mrs. Lan is ready. 4 stories written.')).toBeTruthy()
    expect(piece('Watch it build')).toBeTruthy()
  })

  it('hands over the moment the visitor touches it', async () => {
    render(<PersonaStudio />)
    act(() => {
      for (const show of showOnScreen) show()
    })
    await pass(4000)
    const before = blocksOnPage().length
    fireEvent.pointerDown(piece('Paper colors'))
    await pass(20000)
    expect(document.querySelector('.autopilot')).toBeNull()
    expect(document.querySelector('.ghost')).toBeNull()
    expect(blocksOnPage().length).toBeLessThanOrEqual(before)
  })
})
