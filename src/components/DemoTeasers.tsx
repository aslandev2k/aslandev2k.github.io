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
    <div className="teaser-scene teaser-drill">
      {[1, 2, 3, 4].map((repeat) => (
        <span key={repeat} style={{ animationDelay: `${repeat * 0.25}s` }}>
          hope
        </span>
      ))}
      <p>
        {[...'hope'].map((letter, at) => (
          <i key={letter} style={{ animationDelay: `${0.6 + at * 0.22}s` }}>
            {letter}
          </i>
        ))}
      </p>
    </div>
  )
}

function LineTeaser() {
  const art = '/demos-art/line'
  return (
    <svg
      className="teaser-scene teaser-line"
      viewBox="0 0 240 138"
      preserveAspectRatio="xMidYMid slice"
    >
      <title>A crate falls on a parachute and is caught</title>
      <image href={`${art}/backdrop-small.webp`} width="240" height="138" />
      <image href={`${art}/player-base.webp`} x="26" y="62" width="64" height="60" />
      <path className="teaser-shot" d="M68 69 L166 62" />
      <g transform="rotate(-4 45 70)">
        <image href={`${art}/cannon-barrel.webp`} x="43" y="66" width="26" height="9" />
      </g>
      <image href={`${art}/cannon-hub.webp`} x="38" y="64" width="13" height="13.5" />
      <g className="teaser-crate">
        <image href={`${art}/canopy.webp`} x="139" y="9" width="54" height="40" />
        <image href={`${art}/crate.webp`} x="128" y="48" width="76" height="29" />
        <text x="166" y="66" lang="vi">
          hy vọng
        </text>
      </g>
      <circle className="teaser-ring" cx="166" cy="62" r="34" />
      <text className="teaser-caught" x="166" y="69">
        hope
      </text>
    </svg>
  )
}

function LettersTeaser() {
  return (
    <div className="teaser-scene teaser-letters">
      {[0, 1, 2, 3, 4].map((bubble) => (
        <span
          key={bubble}
          style={{ left: `${12 + bubble * 19}%`, animationDelay: `${-bubble * 1.3}s` }}
        />
      ))}
      <p>
        {[...'word'].map((letter, at) => (
          <i key={letter} style={{ animationDelay: `${at * 0.28}s` }}>
            {letter}
          </i>
        ))}
      </p>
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

type DemoTeasersProps = { slug: string; name: string; demos: ProjectDemo[] }

// Small moving pictures that lead to the demos of one project.
export function DemoTeasers({ slug, name, demos }: DemoTeasersProps) {
  return (
    <ul className="teasers" aria-label={`Live demos of ${name}`}>
      {demos.map((demo) => {
        const Drawing = drawings[demo.id]
        return (
          <li key={demo.id}>
            <a href={`/demos/${slug}/#${demo.id}`}>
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
