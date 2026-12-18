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

const drawings: Record<ProjectDemo['id'], () => React.JSX.Element> = {
  board: BoardTeaser,
  persona: PersonaTeaser,
}

// Two small moving pictures that lead to the demos page.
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
