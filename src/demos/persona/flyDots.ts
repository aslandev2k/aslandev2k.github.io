// A handful of dots that carry a block's idea to the story it produced, and on
// to the phone. Decoration only: the story appears with or without them.
const DOTS = 16
const FLIGHT_MS = 720
const STAGGER_MS = 16

type Spot = { x: number; y: number }

function centerOf(element: Element, root: DOMRect): Spot {
  const rect = element.getBoundingClientRect()
  return { x: rect.left - root.left + rect.width / 2, y: rect.top - root.top + rect.height / 2 }
}

export function flyDots(root: HTMLElement, from: Element, to: Element, delay = 0) {
  if (typeof root.animate !== 'function') return
  const rootRect = root.getBoundingClientRect()
  const start = centerOf(from, rootRect)
  const end = centerOf(to, rootRect)
  for (let index = 0; index < DOTS; index++) {
    const angle = (index / DOTS) * Math.PI * 2
    const spread = 26 + (index % 4) * 12
    const bendX = (start.x + end.x) / 2 + Math.cos(angle) * spread * 2
    const bendY = (start.y + end.y) / 2 + Math.sin(angle) * spread * 2
    const dot = document.createElement('i')
    dot.className = 'fly-dot'
    root.append(dot)
    const flight = dot.animate(
      [
        {
          transform: `translate(${start.x + Math.cos(angle) * spread}px, ${start.y + Math.sin(angle) * spread}px) scale(0)`,
          opacity: 0,
        },
        {
          transform: `translate(${bendX}px, ${bendY}px) scale(1.3)`,
          opacity: 1,
          offset: 0.5,
        },
        { transform: `translate(${end.x}px, ${end.y}px) scale(0.4)`, opacity: 0.9 },
      ],
      {
        duration: FLIGHT_MS,
        delay: delay + index * STAGGER_MS,
        easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
        fill: 'both',
      },
    )
    flight.onfinish = () => dot.remove()
    flight.oncancel = () => dot.remove()
  }
}
