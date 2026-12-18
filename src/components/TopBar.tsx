import { type NavLink, profile } from '../data/content.ts'

type TopBarProps = { home: string; links: NavLink[] }

export function TopBar({ home, links }: TopBarProps) {
  return (
    <header className="top">
      <a
        className="brand"
        href={home}
        aria-label={home === '/' ? 'Back to portfolio' : 'Back to top'}
      >
        ntd<span>.</span>
      </a>
      <nav aria-label="Sections">
        <ul className="top-links">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <a className="top-mail" href={`mailto:${profile.email}`}>
        Email
      </a>
    </header>
  )
}
