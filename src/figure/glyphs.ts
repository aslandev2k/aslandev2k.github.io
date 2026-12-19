// The letters on the card, as outlines of Chakra Petch Bold, the font the game
// itself uses (SIL Open Font License). Units are the font's own: y grows upward
// from the baseline and a capital is 700 tall. Each string is one closed path.

export const CAP_HEIGHT = 700

type Glyph = { width: number; outline: string[] }
type Point = [x: number, y: number]

const GLYPHS: Record<string, Glyph> = {
  A: {
    width: 646,
    outline: [
      '261,700 385,700 641,0 503,0 446,155 200,155 143,0 5,0',
      '416,267 323,533 321,533 231,267',
    ],
  },
  B: {
    width: 670,
    outline: [
      '65,700 504,700 604,600 604,404 564,363 635,291 635,108 527,0 65,0',
      '434,407 470,443 470,551 435,586 198,586 198,407',
      '458,114 501,157 501,255 458,298 198,298 198,114',
    ],
  },
  C: {
    width: 655,
    outline: [
      '55,115 55,585 170,700 512,700 625,587 625,480 489,480 489,537 442,584 242,584 191,533 191,167 242,116 442,116 489,163 489,220 625,220 625,113 512,0 170,0',
    ],
  },
  D: {
    width: 688,
    outline: [
      '65,700 513,700 633,580 633,120 513,0 65,0',
      '446,116 497,167 497,533 446,584 201,584 201,116',
    ],
  },
  E: {
    width: 606,
    outline: [
      '65,700 571,700 571,585 201,585 201,408 542,408 542,295 201,295 201,115 571,115 571,0 65,0',
    ],
  },
  F: {
    width: 576,
    outline: ['65,700 561,700 561,585 201,585 201,391 513,391 513,276 201,276 201,0 65,0'],
  },
  H: {
    width: 698,
    outline: [
      '65,700 201,700 201,407 497,407 497,700 633,700 633,0 497,0 497,291 201,291 201,0 65,0',
    ],
  },
  O: {
    width: 700,
    outline: [
      '55,115 55,585 170,700 530,700 645,585 645,115 530,0 170,0',
      '458,116 509,167 509,533 458,584 242,584 191,533 191,167 242,116',
    ],
  },
  P: {
    width: 646,
    outline: [
      '65,700 504,700 611,592 611,347 503,238 201,238 201,0 65,0',
      '442,352 477,387 477,551 442,586 201,586 201,352',
    ],
  },
  R: {
    width: 675,
    outline: [
      '615,232 615,0 479,0 479,201 419,268 201,268 201,0 65,0 65,700 504,700 611,592 611,380 543,311',
      '201,380 442,380 477,415 477,551 442,586 201,586',
    ],
  },
  S: {
    width: 637,
    outline: [
      '50,108 50,208 184,208 184,149 217,116 424,116 458,150 458,266 425,299 160,299 52,407 52,592 160,700 476,700 584,592 584,491 450,491 450,551 417,584 219,584 186,551 186,448 219,415 484,415 592,307 592,110 482,0 158,0',
    ],
  },
  T: { width: 584, outline: ['224,585 15,585 15,700 569,700 569,585 360,585 360,0 224,0'] },
  U: {
    width: 700,
    outline: [
      '65,120 65,700 201,700 201,167 252,116 448,116 499,167 499,700 635,700 635,120 515,0 185,0',
    ],
  },
  W: {
    width: 879,
    outline: [
      '25,700 162,700 247,206 251,206 390,700 492,700 628,206 632,206 717,700 854,700 709,0 582,0 443,492 439,492 297,0 170,0',
    ],
  },
  Y: {
    width: 634,
    outline: ['249,286 0,700 149,700 316,413 318,413 485,700 634,700 385,286 385,0 249,0'],
  },
  '0': {
    width: 652,
    outline: [
      '55,116 55,584 171,700 481,700 597,584 597,116 481,0 171,0',
      '417,116 461,160 461,540 417,584 235,584 191,540 191,160 235,116',
    ],
  },
  '1': { width: 382, outline: ['176,555 25,477 25,602 203,700 312,700 312,0 176,0'] },
  '2': {
    width: 574,
    outline: [
      '39,153 399,480 399,551 366,584 204,584 171,551 171,480 35,480 35,592 143,700 427,700 535,592 535,440 180,124 180,114 539,114 539,0 39,0',
    ],
  },
  '3': {
    width: 603,
    outline: [
      '35,108 35,218 171,218 171,149 204,116 384,116 417,149 417,262 385,294 185,294 185,410 385,410 417,442 417,551 384,584 210,584 177,551 177,482 41,482 41,592 149,700 445,700 553,592 553,402 502,352 553,301 553,108 445,0 143,0',
    ],
  },
  '4': {
    width: 579,
    outline: [
      '348,130 10,130 10,267 321,700 484,700 484,246 569,246 569,130 484,130 484,0 348,0',
      '354,242 354,548 350,548 143,256 143,242',
    ],
  },
  '5': {
    width: 606,
    outline: [
      '45,108 45,222 181,222 181,149 214,116 392,116 425,149 425,307 392,340 55,340 55,700 547,700 547,584 189,584 189,456 452,456 561,347 561,108 453,0 153,0',
    ],
  },
  '6': {
    width: 622,
    outline: [
      '55,108 55,592 163,700 465,700 573,592 573,492 437,492 437,549 402,584 226,584 191,549 191,384 250,441 469,441 577,333 577,108 469,0 163,0',
      '406,116 441,151 441,290 406,325 264,325 191,250 191,151 226,116',
    ],
  },
  '7': { width: 522, outline: ['355,575 355,584 5,584 5,700 497,700 497,572 216,0 72,0'] },
  '×': {
    width: 508,
    outline: [
      '336,264 468,132 386,50 254,182 122,50 40,132 172,264 40,396 122,478 254,346 386,478 468,396',
    ],
  },
}

export function glyphWidth(char: string): number {
  return GLYPHS[char].width
}

function readOutline(char: string): Point[][] {
  return GLYPHS[char].outline.map((path) =>
    path.split(' ').map((pair) => {
      const [x, y] = pair.split(',').map(Number)
      return [x, y]
    }),
  )
}

// Even-odd rule: a point inside the hole of an O is outside the letter.
function isInside(paths: Point[][], x: number, y: number): boolean {
  let inside = false
  for (const path of paths) {
    path.forEach(([x1, y1], index) => {
      const [x2, y2] = path[(index + 1) % path.length]
      if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) inside = !inside
    })
  }
  return inside
}

function distanceToEdge(paths: Point[][], x: number, y: number): number {
  let nearest = Number.POSITIVE_INFINITY
  for (const path of paths) {
    path.forEach(([x1, y1], index) => {
      const [x2, y2] = path[(index + 1) % path.length]
      const length = (x2 - x1) ** 2 + (y2 - y1) ** 2
      const along = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length
      const t = Math.min(1, Math.max(0, along))
      nearest = Math.min(nearest, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)))
    })
  }
  return nearest
}

// Dots along every edge, so the letter stays crisp, then an even fill inside.
function scatter(paths: Point[][], width: number, spacing: number): Point[] {
  const dots: Point[] = []
  for (const path of paths) {
    path.forEach(([x1, y1], index) => {
      const [x2, y2] = path[(index + 1) % path.length]
      const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / spacing))
      for (let step = 0; step < steps; step++) {
        dots.push([x1 + ((x2 - x1) * step) / steps, y1 + ((y2 - y1) * step) / steps])
      }
    })
  }
  const rowHeight = spacing * Math.sqrt(0.75)
  for (let row = 0; row * rowHeight < CAP_HEIGHT; row++) {
    for (let x = row % 2 === 0 ? 0 : spacing / 2; x < width; x += spacing) {
      const y = row * rowHeight
      if (isInside(paths, x, y) && distanceToEdge(paths, x, y) > spacing * 0.75) dots.push([x, y])
    }
  }
  return dots
}

// How many dots a letter needs at one fixed spacing: its share of a word's dots.
export function glyphInk(char: string): number {
  return scatter(readOutline(char), glyphWidth(char), 40).length
}

// Exactly `count` dots that fill one letter, sorted from its top to its foot,
// so a dot that moves on to the next letter travels mostly sideways.
export function fillGlyph(char: string, count: number): Point[] {
  if (count === 0) return []
  const paths = readOutline(char)
  const width = glyphWidth(char)
  // The tightest spacing that does not need more dots than there are.
  let tooTight = 4
  let loose = 2000
  for (let attempt = 0; attempt < 16; attempt++) {
    const middle = (tooTight + loose) / 2
    if (scatter(paths, width, middle).length > count) tooTight = middle
    else loose = middle
  }
  const found = scatter(paths, width, loose)
  // The few dots left over, or missing, are not worth a wider gap.
  const dots = Array.from({ length: count }, (_, index) => found[index % found.length])
  return dots.sort((a, b) => b[1] - a[1] || a[0] - b[0])
}
