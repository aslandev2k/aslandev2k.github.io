// The words on the demo pages. Every app has a page of its own, so a visitor
// only loads the pictures of the app they came to see.

export const demosPage = {
  title: 'Try the work.',
  intro:
    'Moving pictures of things I built: what each one does, and why it helps. Pick a project, then type, drag or tap to take over.',
  note: 'Made for this site. These are illustrations, not the screens or the code of the apps.',
}

export const demoIds = ['board', 'persona', 'drill', 'line', 'letters'] as const
export type DemoId = (typeof demoIds)[number]

export type DemoCopy = {
  id: DemoId
  // Two or three words, for the links at the top of its page.
  short: string
  title: string
  summary: string
  lines: string[]
}

// `slug` is the folder of its page and the chapter of the same project on the portfolio.
export type DemoApp = {
  slug: 'product-go' | 'speedrun-english'
  name: string
  kind: string
  summary: string
  // What is drawn and what is made up, at the foot of its page.
  note: string
  demos: DemoCopy[]
}

export const demoApps: DemoApp[] = [
  {
    slug: 'product-go',
    name: 'Product Go',
    kind: 'Jira add-on, DevSamurai',
    summary:
      'A planning board for product teams. Two ideas from it: keep a huge board light, and keep the customer in sight.',
    note: 'Made for this page. These are illustrations, not the screens or the code of Product Go. The shop and its customers are made up.',
    demos: [
      {
        id: 'board',
        short: 'The board',
        title: 'A 1,000-card board that stays smooth',
        summary:
          'A big product team can have 1,000 cards on one board. Drawing all of them at once makes the page slow to scroll and drag.',
        lines: [
          'Product Go draws a card in full only while it is on screen.',
          'Every other card is an empty frame of the same size, so nothing jumps when it fills.',
          'Drag the light around, or draw all 1,000 to see what the page is spared.',
        ],
      },
      {
        id: 'persona',
        short: 'The persona',
        title: 'Know the customer, then write the story',
        summary:
          'A persona is a one-page portrait of one group of customers. It keeps a team building for a real kind of person, not for everyone at once.',
        lines: [
          'In Product Go, a team drags blocks onto the page and picks its colors.',
          'The finished persona goes on a goal of the board, next to the stories written for that customer.',
        ],
      },
    ],
  },
  {
    slug: 'speedrun-english',
    name: 'Speedrun English',
    kind: 'macOS game, personal project',
    summary:
      'A game that teaches English words to Vietnamese speakers. The idea is extreme repetition: meet a word so many times that it stays, and make every time feel like play.',
    note: 'Made for this page. These are illustrations, not the screens or the code of the app. The scenes use the art of its own games. The learner who plays on their own is made up.',
    demos: [
      {
        id: 'drill',
        short: 'The typing drill',
        title: 'Cover one part, keep the word',
        summary:
          'Flash cards at full speed. The same few words keep coming back, and each time another part of the card is covered.',
        lines: [
          'In the app, a learner covers the meaning, the letters, or both.',
          'Whatever is covered can be worked out from what still shows.',
          'Here, every repeat leaves the word shining brighter in the dark. That is the memory forming.',
        ],
      },
      {
        id: 'line',
        short: 'Hold the Line',
        title: 'Remember it before it lands',
        summary:
          'Meanings fall from the sky like supply drops. Type the English word in time and the crate bursts.',
        lines: [
          'Played again and again, it trains one reflex: see the meaning, know the word.',
          'Watch the lines climb. Each round, the same words are caught higher up.',
          'Once words come by themselves, a sentence is easy to build.',
        ],
      },
      {
        id: 'letters',
        short: 'Letter Rise',
        title: 'A gentle start, full of hints',
        summary:
          'The calm game. It wakes the memory softly, with clues that all point to the same word.',
        lines: [
          'The meaning, a sentence with a gap and one place per letter leave little room for another word.',
          'The letters are already there. A hint lights up the right ones.',
          'Every letter found lets more light into the water.',
        ],
      },
    ],
  },
]

export const demoPath = (slug: DemoApp['slug']) => `/demos/${slug}/`

// All demos used to share one page. Says where a link to a part of it leads now.
export function movedDemo(hash: string): string | undefined {
  const part = hash.slice(1)
  for (const app of demoApps) {
    if (app.slug === part) return demoPath(app.slug)
    if (app.demos.some((demo) => demo.id === part)) return `${demoPath(app.slug)}#${part}`
  }
}
