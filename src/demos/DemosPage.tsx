import type { ReactNode } from 'react'
import { TopBar } from '../components/TopBar.tsx'
import { type NavLink, profile } from '../data/content.ts'
import { boardCopy, type DemoCopy, demosPage, personaCopy } from '../data/demos.ts'
import { BoardArt } from './board/BoardArt.tsx'
import { PersonaStudio } from './persona/PersonaStudio.tsx'

const links: NavLink[] = [
  { href: '/', label: 'Portfolio' },
  { href: '#board', label: 'The board' },
  { href: '#persona', label: 'The persona' },
]

function Demo({ copy, children }: { copy: DemoCopy; children: ReactNode }) {
  return (
    <section className="demo" id={copy.id}>
      <div className="demo-head">
        <h2>{copy.title}</h2>
        <div>
          <p className="demo-summary">{copy.summary}</p>
          <ul className="lines">
            {copy.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      {children}
    </section>
  )
}

export function DemosPage() {
  return (
    <div className="demos-page">
      <a className="skip-link" href="#board">
        Skip to the demos
      </a>
      <TopBar home="/" links={links} />
      <main>
        <header className="demos-hero">
          <h1>{demosPage.title}</h1>
          <p>{demosPage.intro}</p>
        </header>
        <Demo copy={boardCopy}>
          <BoardArt />
        </Demo>
        <Demo copy={personaCopy}>
          <PersonaStudio />
        </Demo>
      </main>
      <footer className="demos-foot">
        <p>{demosPage.note}</p>
        <div className="actions">
          <a className="button button-primary" href={`mailto:${profile.email}`}>
            Email me
          </a>
          <a className="button" href="/">
            Back to the portfolio
          </a>
        </div>
      </footer>
    </div>
  )
}
