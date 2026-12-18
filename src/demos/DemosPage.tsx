import type { ComponentType } from 'react'
import { TopBar } from '../components/TopBar.tsx'
import { type NavLink, profile } from '../data/content.ts'
import { type DemoApp, type DemoCopy, type DemoId, demoApps, demosPage } from '../data/demos.ts'
import { BoardArt } from './board/BoardArt.tsx'
import { PersonaStudio } from './persona/PersonaStudio.tsx'
import { HoldTheLine } from './speedrun/HoldTheLine.tsx'
import { LetterRise } from './speedrun/LetterRise.tsx'
import { TypingDrill } from './speedrun/TypingDrill.tsx'

const links: NavLink[] = [
  { href: '/', label: 'Portfolio' },
  ...demoApps.map((app) => ({ href: `#${app.slug}`, label: app.name })),
]

const pictures: Record<DemoId, ComponentType> = {
  board: BoardArt,
  persona: PersonaStudio,
  drill: TypingDrill,
  line: HoldTheLine,
  letters: LetterRise,
}

function Demo({ copy }: { copy: DemoCopy }) {
  const Picture = pictures[copy.id]
  return (
    <section className="demo" id={copy.id}>
      <div className="demo-head">
        <h3>{copy.title}</h3>
        <div>
          <p className="demo-summary">{copy.summary}</p>
          <ul className="lines">
            {copy.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      <Picture />
    </section>
  )
}

function App({ app }: { app: DemoApp }) {
  return (
    <section className="demo-app" id={app.slug}>
      <header className="demo-app-head">
        <p className="chapter-meta">{app.kind}</p>
        <h2>{app.name}</h2>
        <p className="demo-summary">{app.summary}</p>
        <p className="links">
          <a href={`/#${app.slug}`}>The whole project</a>
        </p>
      </header>
      {app.demos.map((copy) => (
        <Demo key={copy.id} copy={copy} />
      ))}
    </section>
  )
}

export function DemosPage() {
  return (
    <div className="demos-page">
      <a className="skip-link" href={`#${demoApps[0].slug}`}>
        Skip to the demos
      </a>
      <TopBar home="/" links={links} />
      <main>
        <header className="demos-hero">
          <h1>{demosPage.title}</h1>
          <p>{demosPage.intro}</p>
          <nav className="demos-index" aria-label="Demos by app">
            {demoApps.map((app) => (
              <div key={app.slug}>
                <a href={`#${app.slug}`}>{app.name}</a>
                <ul>
                  {app.demos.map((demo) => (
                    <li key={demo.id}>
                      <a href={`#${demo.id}`}>{demo.short}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </header>
        {demoApps.map((app) => (
          <App key={app.slug} app={app} />
        ))}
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
