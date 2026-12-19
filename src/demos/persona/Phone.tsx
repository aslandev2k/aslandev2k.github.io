import type { AppPiece, Persona, PersonaStory } from '../../data/personas.ts'

const products: [string, string][] = [
  ['Rice', '$4.20'],
  ['Eggs', '$2.10'],
  ['Milk', '$1.80'],
  ['Tofu', '$0.90'],
  ['Fish', '$5.40'],
  ['Limes', '$1.20'],
]
const plainMenu = ['home', 'search', 'basket', 'heart', 'person']
const icons: Record<string, string> = {
  home: 'M3 9l7-6 7 6v8H3z',
  search: 'M9 3a6 6 0 100 12A6 6 0 009 3zM13.5 13.5L18 18',
  basket: 'M2 7h16l-2 10H4zM6 7l3-5M14 7l-3-5',
  heart: 'M10 17L3 10a4 4 0 017-5 4 4 0 017 5z',
  person: 'M10 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM3 18c1-9 13-9 14 0',
}

function Piece({ piece }: { piece: AppPiece }) {
  if (piece.look === 'choices') {
    return (
      <div className="piece piece-choices">
        <b>{piece.title}</b>
        {piece.detail?.split(',').map((choice) => (
          <span key={choice}>{choice}</span>
        ))}
      </div>
    )
  }
  return (
    <div className={`piece piece-${piece.look}`}>
      <b>{piece.title}</b>
      {piece.detail ? <span>{piece.detail}</span> : null}
      {piece.look === 'meter' ? (
        <i className="bar">
          <i style={{ width: '64%' }} />
        </i>
      ) : null}
    </div>
  )
}

type PhoneProps = { persona: Persona; isOn: (story: PersonaStory) => boolean }

// The made-up grocery app. Each finished story changes one thing on it.
export function Phone({ persona, isOn }: PhoneProps) {
  const changes = persona.stories.filter(isOn)
  const hasEffect = (effect: PersonaStory['effect']) =>
    changes.some((story) => story.effect === effect)

  const piecesAt = (place: AppPiece['place']) =>
    persona.stories.map((story) =>
      story.piece?.place === place ? (
        <div className="piece-slot" key={story.id} data-on={isOn(story)}>
          <div>
            <Piece piece={story.piece} />
          </div>
        </div>
      ) : null,
    )

  return (
    <div
      className="phone"
      role="img"
      aria-label={`A grocery app with ${changes.length} of ${persona.stories.length} changes made for ${persona.name}`}
      data-large-text={hasEffect('large-text')}
      data-simple-menu={hasEffect('simple-menu')}
    >
      <div className="phone-screen">
        <p className="phone-head">Corner Market</p>
        <p className="phone-search">Search 4,000 products</p>
        {piecesAt('top')}
        {piecesAt('middle')}
        <div className="phone-products">
          {products.map(([name, price]) => (
            <p key={name}>
              <i />
              <span>{name}</span>
              <b>{price}</b>
            </p>
          ))}
        </div>
      </div>
      <div className="phone-foot">
        {piecesAt('bottom')}
        <div className="phone-menu">
          <div className="phone-icons">
            {plainMenu.map((icon) => (
              <svg key={icon} viewBox="0 0 20 20" aria-hidden="true">
                <path d={icons[icon]} />
              </svg>
            ))}
          </div>
          <div className="phone-words">
            <span>Shop</span>
            <span>Call for help</span>
          </div>
        </div>
      </div>
    </div>
  )
}
