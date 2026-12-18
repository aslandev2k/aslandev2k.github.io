// The made-up board: a story map for a grocery delivery app. Every card is
// worked out from its number, so 1,000 of them cost no data.

export const COLUMNS = 25
export const RELEASES = 5
export const ROWS_PER_RELEASE = 8
export const ROWS = RELEASES * ROWS_PER_RELEASE
export const TOTAL_CARDS = COLUMNS * ROWS

// Sizes in board pixels.
export const CARD_WIDTH = 184
export const CARD_HEIGHT = 92
export const GAP = 10
export const PADDING = 16
export const RELEASE_LABEL = 34

const COLUMN_STEP = CARD_WIDTH + GAP
const ROW_STEP = CARD_HEIGHT + GAP
const RELEASE_STEP = RELEASE_LABEL + ROWS_PER_RELEASE * ROW_STEP

export const BOARD_WIDTH = PADDING * 2 + COLUMNS * COLUMN_STEP - GAP
export const BOARD_HEIGHT = PADDING * 2 + RELEASES * RELEASE_STEP - GAP

// What the stories of each column are about.
const THINGS: readonly string[] = [
  'the sign-up form',
  'the store list',
  'the search results',
  'the aisle page',
  'the deals page',
  'the product page',
  'the allergy labels',
  'the basket',
  'the swap screen',
  'the coupon box',
  'the delivery calendar',
  'the address form',
  'the delivery note',
  'the order summary',
  'the payment screen',
  'the receipt',
  'the delivery map',
  'the driver chat',
  'the delivery checklist',
  'the problem form',
  'the refund page',
  'the rating screen',
  'the past orders',
  'the shared list',
  'the settings page',
]

const TASKS: readonly ((thing: string) => string)[] = [
  (thing) => `Open ${thing} in one tap`,
  (thing) => `Show ${thing} in large text`,
  (thing) => `Keep ${thing} after closing the app`,
  (thing) => `Load ${thing} on a slow connection`,
  (thing) => `Read ${thing} aloud`,
  (thing) => `Add a short help tip to ${thing}`,
  (thing) => `Translate ${thing} to Vietnamese`,
  (thing) => `Test ${thing} with older shoppers`,
  (thing) => `Fit ${thing} on a small phone`,
  (thing) => `Add a back button to ${thing}`,
  (thing) => `Make ${thing} work with one hand`,
  (thing) => `Add a dark version of ${thing}`,
  (thing) => `Shorten ${thing} to one screen`,
  (thing) => `Count visits to ${thing}`,
  (thing) => `Use plain words in ${thing}`,
  (thing) => `Add icons with labels to ${thing}`,
  (thing) => `Let a family member open ${thing}`,
  (thing) => `Speed up ${thing} on old phones`,
  (thing) => `Undo a mistake in ${thing}`,
  (thing) => `Add a support link to ${thing}`,
]

export type Status = 'done' | 'review' | 'doing' | 'todo'

export type BoardCard = {
  key: string
  title: string
  status: Status
}

function columnOf(index: number): number {
  return index % COLUMNS
}

function rowOf(index: number): number {
  return Math.floor(index / COLUMNS)
}

// Earlier releases are further along, like on a real board.
function statusOf(release: number, mix: number): Status {
  const progress = mix - release * 3
  if (progress >= 4) return 'done'
  if (progress >= 2) return 'review'
  if (progress >= 0) return 'doing'
  return 'todo'
}

export function cardAt(index: number): BoardCard {
  const column = columnOf(index)
  const row = rowOf(index)
  const release = Math.floor(row / ROWS_PER_RELEASE)
  const mix = (row * 7 + column * 3) % TASKS.length
  return {
    key: `SHOP-${index + 1}`,
    title: TASKS[mix](THINGS[column]),
    status: statusOf(release, (column * 5 + row * 3) % 11),
  }
}

// Top-left corner of a card, in board pixels.
export function cardPosition(index: number): { x: number; y: number } {
  const row = rowOf(index)
  const release = Math.floor(row / ROWS_PER_RELEASE)
  return {
    x: PADDING + columnOf(index) * COLUMN_STEP,
    y:
      PADDING +
      release * RELEASE_STEP +
      RELEASE_LABEL +
      (row - release * ROWS_PER_RELEASE) * ROW_STEP,
  }
}
