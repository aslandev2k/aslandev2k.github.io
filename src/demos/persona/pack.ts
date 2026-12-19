// Where each block sits on the persona page. Blocks are dropped in order into
// the shortest column, so any order gives a tidy page with no overlaps.
// Sizes are in page units: one column is 20 units wide on every screen.
import type { BlockId } from '../../data/personas.ts'

export const COLUMN_UNITS = 20

export type ColumnCount = 2 | 3
export type Box = { x: number; y: number; width: number; height: number }
export type Packed = { boxes: Map<BlockId, Box>; height: number }

type Size = { columns: number; height: number }

const standard: Size = { columns: 1, height: 18 }
const sizes: Record<ColumnCount, Partial<Record<BlockId, Size>>> = {
  3: { photo: { columns: 1, height: 28 }, quote: { columns: 2, height: 10 } },
  2: { photo: { columns: 1, height: 32 }, quote: { columns: 1, height: 14 } },
}

function sizeOf(block: BlockId, columns: ColumnCount): Size {
  return sizes[columns][block] ?? standard
}

export function pack(order: readonly BlockId[], columns: ColumnCount): Packed {
  const bottoms = new Array<number>(columns).fill(0)
  const boxes = new Map<BlockId, Box>()
  for (const block of order) {
    const size = sizeOf(block, columns)
    let bestColumn = 0
    let bestTop = Number.POSITIVE_INFINITY
    for (let column = 0; column + size.columns <= columns; column++) {
      const top = Math.max(...bottoms.slice(column, column + size.columns))
      if (top < bestTop) {
        bestTop = top
        bestColumn = column
      }
    }
    bottoms.fill(bestTop + size.height, bestColumn, bestColumn + size.columns)
    boxes.set(block, {
      x: bestColumn * COLUMN_UNITS,
      y: bestTop,
      width: size.columns * COLUMN_UNITS,
      height: size.height,
    })
  }
  return { boxes, height: Math.max(...bottoms) }
}

export function insertAt(order: readonly BlockId[], block: BlockId, index: number): BlockId[] {
  const next = order.filter((other) => other !== block)
  next.splice(index, 0, block)
  return next
}

// Tries every place the block could go and keeps the one that lands closest
// to the pointer.
export function closestIndex(
  order: readonly BlockId[],
  block: BlockId,
  point: { x: number; y: number },
  columns: ColumnCount,
): number {
  const others = order.filter((other) => other !== block)
  let best = others.length
  let bestDistance = Number.POSITIVE_INFINITY
  for (let index = 0; index <= others.length; index++) {
    const box = pack(insertAt(others, block, index), columns).boxes.get(block)
    if (!box) continue
    const distance = Math.hypot(box.x + box.width / 2 - point.x, box.y + box.height / 2 - point.y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = index
    }
  }
  return best
}
