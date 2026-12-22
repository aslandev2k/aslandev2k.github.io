import type { ComponentType } from 'react'
import { TopBar } from '../components/TopBar.tsx'
import type { NavLink } from '../data/content.ts'
import {
  type DemoApp,
  type DemoCopy,
  type DemoId,
  demoApps,
  demoPath,
  siteApp,
} from '../data/demos.ts'
import { SiteDoor } from './AppDoor.tsx'
import { DemosFoot } from './DemosFoot.tsx'

function Demo({ copy, Picture }: { copy: DemoCopy; Picture: ComponentType }) {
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
      <Picture />
    </section>
  )
}

type ProjectPageProps = {
  slug: DemoApp['slug']
  // Handed in by the page of the project, so no page loads the pictures of another.
  pictures: Partial<Record<DemoId, ComponentType>>
}

// The demos of one project, with the way to the other projects above and below them.
export function ProjectPage({ slug, pictures }: ProjectPageProps) {
  const app = demoApps.find((other) => other.slug === slug)
  if (!app) throw new Error(`No demos for ${slug}`)
  const links: NavLink[] = [
    { href: '/', label: 'Portfolio' },
    { href: '/demos/', label: 'All demos' },
    ...app.demos.map((demo) => ({ href: `#${demo.id}`, label: demo.short })),
  ]

  return (
    <div className="demos-page">
      <a className="skip-link" href={`#${app.demos[0].id}`}>
        Skip to the demos
      </a>
      <TopBar home="/" links={links} />
      <main>
        <header className="demos-hero project-hero">
          <nav className="app-tabs" aria-label="Demos by project">
            {demoApps.map((other) => (
              <a
                key={other.slug}
                href={demoPath(other.slug)}
                aria-current={other.slug === slug ? 'page' : undefined}
              >
                {other.name}
              </a>
            ))}
            <a href={siteApp.href} target="_blank" rel="noreferrer">
              {siteApp.name}
              <span aria-hidden="true"> ↗</span>
            </a>
          </nav>
          <div>
            <p className="chapter-meta">{app.kind}</p>
            <h1>{app.name}</h1>
          </div>
          <p>{app.summary}</p>
          <p className="links">
            {app.demos.map((demo) => (
              <a key={demo.id} href={`#${demo.id}`}>
                {demo.short}
              </a>
            ))}
            <a href={`/#${app.slug}`}>The whole project</a>
          </p>
        </header>
        {app.demos.map((copy) => {
          const Picture = pictures[copy.id]
          return Picture ? <Demo key={copy.id} copy={copy} Picture={Picture} /> : null
        })}
        <SiteDoor label="Next project" />
      </main>
      <DemosFoot note={app.note} />
    </div>
  )
}
