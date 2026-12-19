import type { Persona } from '../../data/personas.ts'

// Flat portraits that take their colors from the theme around them.
const hair: Record<Persona['id'], React.JSX.Element> = {
  lan: (
    <g className="portrait-gray">
      <circle cx="50" cy="15" r="10" />
      <path d="M26 47c-2-19 9-29 24-29s26 10 24 29c-4-10-12-15-24-15s-20 5-24 15z" />
    </g>
  ),
  minh: (
    <g className="portrait-dark">
      <path d="M27 45c-3-19 8-28 24-28 15 0 25 9 22 28-2-7-5-11-9-13-9 3-22 3-29 0-4 3-6 7-8 13z" />
    </g>
  ),
  vy: (
    <g className="portrait-dark">
      <path d="M25 72c-5-34 2-55 25-55s30 21 25 55l-9-2c3-13 3-24-1-33-10 1-20-1-27-6-5 9-6 23-4 39z" />
    </g>
  ),
}

const extras: Record<Persona['id'], React.JSX.Element | null> = {
  lan: (
    <g className="portrait-line">
      <circle cx="41" cy="48" r="7" />
      <circle cx="59" cy="48" r="7" />
      <path d="M48 48h4" />
    </g>
  ),
  minh: (
    <g className="portrait-line">
      <path d="M37 41h8M55 41h8" />
    </g>
  ),
  vy: (
    <g className="portrait-line">
      <path d="M29 50c0-28 42-28 42 0" />
      <path d="M29 48v9M71 48v9" strokeWidth="7" />
    </g>
  ),
}

export function Portrait({ persona }: { persona: Persona['id'] }) {
  return (
    <svg className="portrait" viewBox="0 0 100 100" aria-hidden="true">
      <rect className="portrait-back" width="100" height="100" />
      <path className="portrait-shirt" d="M14 100c2-20 16-27 36-27s34 7 36 27z" />
      <path className="portrait-skin" d="M42 62h16v14c-4 5-12 5-16 0z" />
      <ellipse className="portrait-skin" cx="50" cy="48" rx="20" ry="23" />
      {hair[persona]}
      <g className="portrait-dark">
        <circle cx="41" cy="48" r="2" />
        <circle cx="59" cy="48" r="2" />
      </g>
      <path className="portrait-line" d="M43 59c4 4 10 4 14 0" />
      {extras[persona]}
    </svg>
  )
}
