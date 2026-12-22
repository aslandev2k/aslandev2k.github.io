import { TopBar } from '../components/TopBar.tsx'
import type { NavLink } from '../data/content.ts'
import { demoApps, demoPath, demosPage, siteApp } from '../data/demos.ts'
import { AppDoor, SiteDoor } from './AppDoor.tsx'
import { DemosFoot } from './DemosFoot.tsx'

const links: NavLink[] = [
  { href: '/', label: 'Portfolio' },
  ...demoApps.map((app) => ({ href: demoPath(app.slug), label: app.name })),
]

// Leads to the demos of each project and runs none of them itself.
export function DemosPage() {
  return (
    <div className="demos-page">
      <a className="skip-link" href="#projects">
        Skip to the projects
      </a>
      <TopBar home="/" links={links} />
      <main>
        <header className="demos-hero">
          <h1>{demosPage.title}</h1>
          <p>{demosPage.intro}</p>
        </header>
        <div id="projects">
          {demoApps.map((app) => (
            <AppDoor key={app.slug} app={app} label={app.kind} />
          ))}
          <SiteDoor label={siteApp.kind} />
        </div>
      </main>
      <DemosFoot note={demosPage.note} />
    </div>
  )
}
