// The words on the demo pages. Every app has a page of its own, so a visitor
// only loads the pictures of the app they came to see.
import { speedrunSite } from './content.ts'

export const demosPage = {
  title: 'Try the work.',
  intro:
    'Moving pictures of things I built: what each one does, and why it helps. Pick a project, then drag or tap to take over.',
  note: 'Made for this site. These are illustrations, not the screens or the code of the apps.',
}

export const demoIds = ['board', 'persona'] as const
export type DemoId = (typeof demoIds)[number]

export type DemoCopy = {
  id: DemoId
  // Two or three words, for the links at the top of its page.
  short: string
  title: string
  summary: string
  lines: string[]
}

// What the way into a project says, wherever it leads.
export type AppIntro = {
  name: string
  kind: string
  summary: string
}

// `slug` is the folder of its page and the chapter of the same project on the portfolio.
export type DemoApp = AppIntro & {
  slug: 'product-go'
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
]

// A project that shows itself on a website of its own instead of a page here.
export const siteApp: AppIntro & { href: string } = {
  name: 'Speedrun English',
  kind: 'macOS game, personal project',
  summary:
    'A game that teaches English words to Vietnamese speakers. The idea is extreme repetition: meet a word so many times that it stays, and make every time feel like play.',
  href: speedrunSite,
}

export const demoPath = (slug: DemoApp['slug']) => `/demos/${slug}/`

// All demos used to share one page. Says where a link to a part of it leads now.
export function movedDemo(hash: string): string | undefined {
  const part = hash.slice(1)
  for (const app of demoApps) {
    if (app.slug === part) return demoPath(app.slug)
    if (app.demos.some((demo) => demo.id === part)) return `${demoPath(app.slug)}#${part}`
  }
}
