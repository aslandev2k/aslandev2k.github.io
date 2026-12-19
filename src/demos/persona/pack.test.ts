import { describe, expect, it } from 'vitest'
import { type BlockId, blockIds } from '../../data/personas.ts'
import { COLUMN_UNITS, type ColumnCount, closestIndex, insertAt, pack } from './pack.ts'

const columnCounts: ColumnCount[] = [2, 3]

// Every order of every subset would be 13,700 pages per layout, still quick.
function* orders(left: readonly BlockId[], taken: BlockId[] = []): Generator<BlockId[]> {
  yield taken
  for (const block of left) {
    yield* orders(
      left.filter((other) => other !== block),
      [...taken, block],
    )
  }
}

describe.each(columnCounts)('a page with %i columns', (columns) => {
  it('never overlaps two blocks or leaves the page, in any order', () => {
    let pages = 0
    let broken = 0
    for (const order of orders(blockIds)) {
      pages++
      const { boxes, height } = pack(order, columns)
      const list = [...boxes.values()]
      if (list.length !== order.length) broken++
      for (const [index, a] of list.entries()) {
        if (a.x < 0 || a.x + a.width > columns * COLUMN_UNITS || a.y + a.height > height) broken++
        for (const b of list.slice(index + 1)) {
          const apart =
            a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y
          if (!apart) broken++
        }
      }
    }
    expect(pages).toBe(13700)
    expect(broken).toBe(0)
  })

  it('fills the page to one even edge when every block is on it', () => {
    const { boxes, height } = pack(blockIds, columns)
    const area = [...boxes.values()].reduce((sum, box) => sum + box.width * box.height, 0)
    const gaps = columns * COLUMN_UNITS * height - area
    expect(gaps).toBe(0)
  })

  it('finds the place under the pointer', () => {
    for (const block of blockIds) {
      const box = pack(blockIds, columns).boxes.get(block)
      if (!box) throw new Error(`${block} is missing`)
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      const index = closestIndex(blockIds, block, point, columns)
      const landed = pack(insertAt(blockIds, block, index), columns).boxes.get(block)
      expect(landed).toEqual(box)
    }
  })
})
