// The words on the demos page, app by app. The shop, its customers and its
// stories are made up for this page.

export const demosPage = {
  title: 'Try the work.',
  intro:
    'Moving pictures of things I built: what each one does, and why it helps. They play by themselves. Type, drag or tap to take over.',
  note: 'Made for this page. These are illustrations, not the screens or the code of the apps. The Speedrun English scenes use the art of its own games. The shop, its customers and the learner who plays on their own are made up.',
}

export const demoIds = ['board', 'persona', 'drill', 'line', 'letters'] as const
export type DemoId = (typeof demoIds)[number]

export type DemoCopy = {
  id: DemoId
  // Two or three words, for the list at the top of the page.
  short: string
  title: string
  summary: string
  lines: string[]
}

// `slug` is the chapter of the same project on the portfolio.
export type DemoApp = {
  slug: string
  name: string
  kind: string
  summary: string
  demos: DemoCopy[]
}

export const demoApps: DemoApp[] = [
  {
    slug: 'product-go',
    name: 'Product Go',
    kind: 'Jira add-on, DevSamurai',
    summary:
      'A planning board for product teams. Two ideas from it: keep a huge board light, and keep the customer in sight.',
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

export const blockIds = [
  'photo',
  'quote',
  'about',
  'goals',
  'skills',
  'frustrations',
  'personality',
] as const
export type BlockId = (typeof blockIds)[number]

export const blockNames: Record<BlockId, string> = {
  photo: 'Photo and name',
  quote: 'Quote',
  about: 'About',
  goals: 'Goals',
  skills: 'Skills',
  frustrations: 'Frustrations',
  personality: 'Personality',
}

export type Theme = { name: string; background: string; title: string; text: string }

export const themes: Theme[] = [
  { name: 'Paper', background: '#fffdf7', title: '#2337ff', text: '#2b2822' },
  { name: 'Rose', background: '#fde8e4', title: '#b3261e', text: '#40201c' },
  { name: 'Garden', background: '#e6f0e2', title: '#1f6b3a', text: '#1d2b20' },
  { name: 'Harbor', background: '#12324a', title: '#ffd166', text: '#e8f1f7' },
  { name: 'Plum', background: '#3a1d4d', title: '#ffb3d1', text: '#f6ecfa' },
  { name: 'Night', background: '#1b1a17', title: '#ff8a5c', text: '#ece8dd' },
]

// Where a story's change shows up in the app.
export type AppPiece = {
  place: 'top' | 'middle' | 'bottom'
  look: 'button' | 'card' | 'meter' | 'choices' | 'note'
  title: string
  detail?: string
}

export type PersonaStory = {
  id: string
  from: BlockId
  want: string
  reason: string
  // Either a new piece on the screen, or a change to the whole screen.
  piece?: AppPiece
  effect?: 'large-text' | 'simple-menu'
}

export type Persona = {
  id: 'lan' | 'minh' | 'vy'
  name: string
  age: number
  role: string
  hook: string
  theme: string
  quote: string
  about: [string, string][]
  goals: string[]
  frustrations: string[]
  // Name and level from 0 to 10.
  skills: [string, number][]
  // Two opposite words and where this person sits between them, 0 to 10.
  personality: [string, string, number][]
  stories: PersonaStory[]
}

export const personas: Persona[] = [
  {
    id: 'lan',
    name: 'Mrs. Lan',
    age: 68,
    role: 'Retired teacher',
    hook: 'Finds apps hard to use',
    theme: 'Garden',
    quote: 'I am always afraid of pressing the wrong button.',
    about: [
      ['Lives', 'Alone'],
      ['Phone', "Her son's old one"],
      ['Shops', 'Every Monday'],
    ],
    goals: ['Buy the same food every week', 'Order without calling her son'],
    skills: [
      ['Using apps', 2],
      ['Reading small text', 2],
      ['Cooking', 9],
    ],
    frustrations: ['Text too small to read', 'Too many choices on one screen'],
    personality: [
      ['Careful', 'Daring', 1],
      ['Patient', 'In a hurry', 2],
      ['Habit', 'Novelty', 1],
    ],
    stories: [
      {
        id: 'lan-repeat',
        from: 'goals',
        want: 'one button that repeats last week',
        reason: 'I do not search for every item again',
        piece: {
          place: 'middle',
          look: 'button',
          title: 'Same as last week',
          detail: '12 items',
        },
      },
      {
        id: 'lan-menu',
        from: 'skills',
        want: 'a menu with two big choices, in words',
        reason: 'I never guess what an icon means',
        effect: 'simple-menu',
      },
      {
        id: 'lan-text',
        from: 'frustrations',
        want: 'large text on every screen',
        reason: 'I can read it without my glasses',
        effect: 'large-text',
      },
      {
        id: 'lan-check',
        from: 'personality',
        want: 'to check my order before I pay',
        reason: 'I never buy something by mistake',
        piece: {
          place: 'bottom',
          look: 'note',
          title: 'Nothing is paid yet',
          detail: 'You will check the order first.',
        },
      },
    ],
  },
  {
    id: 'minh',
    name: 'Minh',
    age: 34,
    role: 'Father of two',
    hook: 'Never has time',
    theme: 'Harbor',
    quote: 'I do the shopping with one hand, on the way home.',
    about: [
      ['Lives', 'With his family'],
      ['Phone', 'New, always in hand'],
      ['Shops', 'Twice a week'],
    ],
    goals: ['Finish an order in two minutes', 'Have dinner ready by seven'],
    skills: [
      ['Using apps', 9],
      ['Planning meals', 4],
      ['Free time', 1],
    ],
    frustrations: ['Items that run out after he orders', 'Waiting at home for a delivery'],
    personality: [
      ['Careful', 'Daring', 6],
      ['Patient', 'In a hurry', 9],
      ['Habit', 'Novelty', 4],
    ],
    stories: [
      {
        id: 'minh-basket',
        from: 'goals',
        want: 'my usual basket ready when I open the app',
        reason: 'I finish in two minutes',
        piece: {
          place: 'middle',
          look: 'card',
          title: 'Your usual basket',
          detail: '14 items, ready to order',
        },
      },
      {
        id: 'minh-slot',
        from: 'skills',
        want: 'to pick a delivery time in one tap',
        reason: 'I do not lose the evening to it',
        piece: { place: 'top', look: 'choices', title: 'Tonight', detail: '6 pm,7 pm,8 pm' },
      },
      {
        id: 'minh-swap',
        from: 'frustrations',
        want: 'a swap offered when something runs out',
        reason: 'dinner still happens',
        piece: {
          place: 'middle',
          look: 'note',
          title: 'Milk ran out',
          detail: 'Swap it for oat milk?',
        },
      },
      {
        id: 'minh-thumb',
        from: 'personality',
        want: 'the order button next to my thumb',
        reason: 'I can shop with one hand',
        piece: { place: 'bottom', look: 'button', title: 'Order now' },
      },
    ],
  },
  {
    id: 'vy',
    name: 'Vy',
    age: 21,
    role: 'Student',
    hook: 'Counts every dollar',
    theme: 'Plum',
    quote: 'I know the price of everything in my basket.',
    about: [
      ['Lives', 'With two housemates'],
      ['Phone', 'Small, full of apps'],
      ['Shops', 'When money comes in'],
    ],
    goals: ['Stay under $25 a week', 'Share the cost with housemates'],
    skills: [
      ['Using apps', 10],
      ['Finding deals', 9],
      ['Cooking', 3],
    ],
    frustrations: ['Fees that appear at the last step', 'Big packs for one person'],
    personality: [
      ['Careful', 'Daring', 7],
      ['Alone', 'Together', 9],
      ['Habit', 'Novelty', 8],
    ],
    stories: [
      {
        id: 'vy-budget',
        from: 'goals',
        want: 'to see my budget while I shop',
        reason: 'I stop before I run out',
        piece: { place: 'top', look: 'meter', title: 'This week', detail: '$16 of $25' },
      },
      {
        id: 'vy-recipe',
        from: 'skills',
        want: 'cheap dinners I can cook in one pan',
        reason: 'I do not waste what I buy',
        piece: {
          place: 'middle',
          look: 'card',
          title: 'Egg fried rice',
          detail: '$2 a plate, one pan',
        },
      },
      {
        id: 'vy-total',
        from: 'frustrations',
        want: 'the full price with delivery from the start',
        reason: 'the last step has no surprise',
        piece: {
          place: 'bottom',
          look: 'note',
          title: 'Total $16.00',
          detail: 'Delivery is already in it.',
        },
      },
      {
        id: 'vy-split',
        from: 'personality',
        want: 'to split an order with my housemates',
        reason: 'we share one delivery fee',
        piece: { place: 'middle', look: 'choices', title: 'Split with', detail: 'Mai,Khoa,+' },
      },
    ],
  },
]
