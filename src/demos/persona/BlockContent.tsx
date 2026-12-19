import { type BlockId, blockNames, type Persona } from '../../data/personas.ts'
import { Portrait } from './Portrait.tsx'

const percent = (level: number) => `${level * 10}%`

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="block-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

const bodies: Record<BlockId, (persona: Persona) => React.JSX.Element> = {
  photo: (persona) => (
    <>
      <Portrait persona={persona.id} />
      <h4 className="block-name">{persona.name}</h4>
      <p>
        {persona.role}, {persona.age}
      </p>
    </>
  ),
  quote: (persona) => <blockquote>{persona.quote}</blockquote>,
  about: (persona) => (
    <dl className="block-facts">
      {persona.about.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  ),
  goals: (persona) => <TextList items={persona.goals} />,
  frustrations: (persona) => <TextList items={persona.frustrations} />,
  skills: (persona) => (
    <ul className="block-bars">
      {persona.skills.map(([label, level]) => (
        <li key={label}>
          <span>{label}</span>
          <i className="bar">
            <i style={{ width: percent(level) }} />
          </i>
        </li>
      ))}
    </ul>
  ),
  personality: (persona) => (
    <ul className="block-bars">
      {persona.personality.map(([low, high, level]) => (
        <li key={low}>
          <span>{low}</span>
          <span>{high}</span>
          <i className="bar bar-balance">
            <i style={{ left: percent(level) }} />
          </i>
        </li>
      ))}
    </ul>
  ),
}

const withoutHeading: ReadonlySet<BlockId> = new Set(['photo', 'quote'])

export function BlockContent({ block, persona }: { block: BlockId; persona: Persona }) {
  return (
    <div className="block-content" data-kind={block}>
      {withoutHeading.has(block) ? null : <h4>{blockNames[block]}</h4>}
      {bodies[block](persona)}
    </div>
  )
}
