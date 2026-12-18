import type { ProjectDemo } from '../data/content.ts'

const FRAMES = Array.from({ length: 24 }, (_, index) => index)
const PIECES = ['face', 'line', 'note', 'note', 'note'] as const

function BoardTeaser() {
  return (
    <div className="teaser-board">
      {FRAMES.map((frame) => (
        <i
          key={frame}
          style={{ animationDelay: `${(frame % 8) * 0.32 + (frame > 15 ? 0.3 : 0)}s` }}
        />
      ))}
    </div>
  )
}

function PersonaTeaser() {
  return (
    <div className="teaser-persona">
      {PIECES.map((piece, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing that never reorders
        <i key={index} data-piece={piece} style={{ animationDelay: `${index * 0.35}s` }} />
      ))}
    </div>
  )
}

function DrillTeaser() {
  return (
    <div className="teaser-drill">
      {[0, 1, 2, 3].map((print) => (
        <i key={print} style={{ animationDelay: `${print * 0.7}s` }}>
          again
        </i>
      ))}
    </div>
  )
}

function LineTeaser() {
  return (
    <svg className="teaser-line" viewBox="0 0 180 108">
      <title>A parachute falls and is caught</title>
      <path className="teaser-shot" d="M90 100 L90 44" />
      <g>
        <path d="M62 34 Q64 8 90 8 Q116 8 118 34 Q104 28 90 34 Q76 28 62 34Z" />
        <path className="teaser-strings" d="M62 34 L78 50 M90 34 L90 50 M118 34 L102 50" />
        <rect x="72" y="50" width="36" height="16" rx="2" />
      </g>
      <path d="M78 104 A12 12 0 0 1 102 104Z" />
    </svg>
  )
}

function LettersTeaser() {
  return (
    <div className="teaser-letters">
      {[...'word'].map((letter, at) => (
        <i key={letter} style={{ animationDelay: `${at * 0.28}s` }}>
          {letter}
        </i>
      ))}
    </div>
  )
}

const drawings: Record<ProjectDemo['id'], () => React.JSX.Element> = {
  board: BoardTeaser,
  persona: PersonaTeaser,
  drill: DrillTeaser,
  line: LineTeaser,
  letters: LettersTeaser,
}

// Small moving pictures that lead to the demos page.
export function DemoTeasers({ demos }: { demos: ProjectDemo[] }) {
  return (
    <ul className="teasers" aria-label="Live demos">
      {demos.map((demo) => {
        const Drawing = drawings[demo.id]
        return (
          <li key={demo.id}>
            <a href={`/demos/#${demo.id}`}>
              <div className="teaser-picture" aria-hidden="true">
                <Drawing />
              </div>
              <strong>
                {demo.title}
                <span aria-hidden="true"> →</span>
              </strong>
              <span>{demo.text}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
