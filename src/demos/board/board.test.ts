import { describe, expect, it } from 'vitest'
import { isLit, lightSize, titleLines } from './boardScene.ts'
import { cameraAt, project } from './camera.ts'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  CARD_HEIGHT,
  CARD_WIDTH,
  cardAt,
  cardPosition,
  TOTAL_CARDS,
} from './cards.ts'
import { createTour } from './tour.ts'

const all = Array.from({ length: TOTAL_CARDS }, (_, index) => index)

describe('the made-up board', () => {
  it('has 1,000 cards that all sit inside the board without sharing a place', () => {
    expect(TOTAL_CARDS).toBe(1000)
    const places = new Set<string>()
    for (const index of all) {
      const { x, y } = cardPosition(index)
      places.add(`${x},${y}`)
      expect(x + CARD_WIDTH).toBeLessThanOrEqual(BOARD_WIDTH)
      expect(y + CARD_HEIGHT).toBeLessThanOrEqual(BOARD_HEIGHT)
    }
    expect(places.size).toBe(TOTAL_CARDS)
  })

  it('never shows the same title on two neighbors', () => {
    for (const index of all.slice(0, -25)) {
      expect(cardAt(index).title).not.toBe(cardAt(index + 1).title)
      expect(cardAt(index).title).not.toBe(cardAt(index + 25).title)
    }
  })

  it('breaks every title into at most three lines that fit the card', () => {
    for (const index of all) {
      const lines = titleLines(cardAt(index).title)
      expect(lines.length).toBeLessThanOrEqual(3)
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(23)
      expect(lines.join(' ')).toBe(cardAt(index).title)
    }
  })
})

describe('the light', () => {
  it('fills only a small share of the cards, wherever it goes', () => {
    const size = lightSize(1440)
    const travel = createTour(
      { x: 900, y: 700 },
      { x: BOARD_WIDTH - size.width, y: BOARD_HEIGHT - size.height },
    )
    for (let seconds = 0; seconds < 200; seconds += 1.7) {
      const spot = travel(seconds)
      const lit = all.filter((index) => isLit(index, { ...spot, ...size })).length
      expect(lit).toBeGreaterThanOrEqual(12)
      expect(lit).toBeLessThanOrEqual(25)
    }
  })

  it('fills a card that is only partly inside', () => {
    const { x, y } = cardPosition(0)
    expect(isLit(0, { x: x + CARD_WIDTH - 1, y, width: 50, height: 50 })).toBe(true)
    expect(isLit(0, { x: x + CARD_WIDTH, y, width: 50, height: 50 })).toBe(false)
  })

  it('starts its tour where it is, moves smoothly and stays on the board', () => {
    const max = { x: 4000, y: 3800 }
    const travel = createTour({ x: 1500, y: 900 }, max)
    let last = travel(0)
    expect(last.x).toBeCloseTo(1500)
    expect(last.y).toBeCloseTo(900)
    for (let seconds = 1 / 60; seconds < 150; seconds += 1 / 60) {
      const next = travel(seconds)
      expect(Math.hypot(next.x - last.x, next.y - last.y)).toBeLessThan(7)
      expect(next.x).toBeGreaterThanOrEqual(0)
      expect(next.x).toBeLessThanOrEqual(max.x)
      expect(next.y).toBeGreaterThanOrEqual(0)
      expect(next.y).toBeLessThanOrEqual(max.y)
      last = next
    }
  })
})

describe('the camera', () => {
  const sizes = [
    [1440, 648],
    [1920, 760],
    [768, 600],
    [390, 600],
  ] as const

  it.each(sizes)('sees the whole board from far away at %i x %i', (width, height) => {
    const frame = { width, height, boardWidth: BOARD_WIDTH, boardHeight: BOARD_HEIGHT }
    const camera = cameraAt(1, { x: 0, y: 0 }, frame)
    for (const index of all) {
      const { x, y } = cardPosition(index)
      for (const corner of [
        project(camera, x, y),
        project(camera, x + CARD_WIDTH, y + CARD_HEIGHT),
      ]) {
        expect(corner).not.toBeNull()
        expect(corner?.x).toBeGreaterThanOrEqual(0)
        expect(corner?.x).toBeLessThanOrEqual(width)
        expect(corner?.y).toBeGreaterThanOrEqual(0)
        expect(corner?.y).toBeLessThanOrEqual(height)
      }
    }
  })

  it.each(sizes)('keeps the light inside the picture up close at %i x %i', (width, height) => {
    const frame = { width, height, boardWidth: BOARD_WIDTH, boardHeight: BOARD_HEIGHT }
    const size = lightSize(width)
    const light = { x: 1200, y: 1500 }
    const center = { x: light.x + size.width / 2, y: light.y + size.height / 2 }
    const camera = cameraAt(0, center, frame)
    for (const x of [light.x, light.x + size.width]) {
      for (const y of [light.y, light.y + size.height]) {
        const corner = project(camera, x, y, 44)
        expect(corner?.x).toBeGreaterThanOrEqual(0)
        expect(corner?.x).toBeLessThanOrEqual(width)
        expect(corner?.y).toBeGreaterThanOrEqual(0)
        expect(corner?.y).toBeLessThanOrEqual(height)
      }
    }
  })
})
