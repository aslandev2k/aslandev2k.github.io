import { profile } from '../data/content.ts'

export function DemosFoot({ note }: { note: string }) {
  return (
    <footer className="demos-foot">
      <p>{note}</p>
      <div className="actions">
        <a className="button button-primary" href={`mailto:${profile.email}`}>
          Email me
        </a>
        <a className="button" href="/">
          Back to the portfolio
        </a>
      </div>
    </footer>
  )
}
