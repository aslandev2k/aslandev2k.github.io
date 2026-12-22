import { DemoTeasers } from '../components/DemoTeasers.tsx'
import { projects } from '../data/content.ts'
import { type DemoApp, demoPath, siteApp } from '../data/demos.ts'

// Keeps the arrow on the line of the last word.
const NO_BREAK_SPACE = '\u00a0'

// The way into the demos of one project: what it is, and a small picture of each demo.
export function AppDoor({ app, label }: { app: DemoApp; label: string }) {
  const demos = projects.find((project) => project.slug === app.slug)?.demos ?? []
  return (
    <section className="app-door">
      <div>
        <p className="chapter-meta">{label}</p>
        <h2>
          <a href={demoPath(app.slug)}>
            {app.name}
            <span aria-hidden="true">{NO_BREAK_SPACE}→</span>
          </a>
        </h2>
        <p className="demo-summary">{app.summary}</p>
      </div>
      <DemoTeasers slug={app.slug} name={app.name} demos={demos} />
    </section>
  )
}

// The way out to the project that has a website of its own.
export function SiteDoor({ label }: { label: string }) {
  return (
    <section className="app-door">
      <div>
        <p className="chapter-meta">{label}</p>
        <h2>
          <a href={siteApp.href} target="_blank" rel="noreferrer">
            {siteApp.name}
            <span aria-hidden="true">{NO_BREAK_SPACE}↗</span>
          </a>
        </h2>
      </div>
      <p className="demo-summary">{siteApp.summary}</p>
    </section>
  )
}
