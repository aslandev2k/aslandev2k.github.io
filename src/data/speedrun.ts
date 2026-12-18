// The word cards of the Speedrun English demos. The sentences are written for
// this page.

export type DrillWord = {
  word: string
  ipa: string
  meaning: string
  // The example sentence, cut where the word stands.
  before: string
  after: string
}

export const drillWords: DrillWord[] = [
  {
    word: 'hope',
    ipa: '/hoʊp/',
    meaning: 'niềm hy vọng',
    before: 'There is still ',
    after: '.',
  },
  { word: 'rain', ipa: '/reɪn/', meaning: 'cơn mưa', before: 'The ', after: ' stopped at noon.' },
  {
    word: 'bridge',
    ipa: '/brɪdʒ/',
    meaning: 'cây cầu',
    before: 'We met on the ',
    after: '.',
  },
  {
    word: 'quiet',
    ipa: '/ˈkwaɪət/',
    meaning: 'yên tĩnh',
    before: 'The house is ',
    after: ' tonight.',
  },
  { word: 'learn', ipa: '/lɝːn/', meaning: 'học', before: 'Children ', after: ' by playing.' },
]

export type LineWord = { word: string; meaning: string }

export const lineWords: LineWord[] = [
  { word: 'hope', meaning: 'hy vọng' },
  { word: 'small', meaning: 'nhỏ' },
  { word: 'light', meaning: 'ánh sáng' },
  { word: 'night', meaning: 'ban đêm' },
]

// The sentence the caught words end up in. Capital letters and marks are added
// where the word lands.
export const lineSentence: { text: string; word?: string }[] = [
  { text: 'Hope', word: 'hope' },
  { text: 'is' },
  { text: 'a' },
  { text: 'small', word: 'small' },
  { text: 'light', word: 'light' },
  { text: 'at' },
  { text: 'night.', word: 'night' },
]
export const lineSentenceMeaning = 'Hy vọng là một ánh sáng nhỏ trong đêm.'

export type PondWord = { word: string; meaning: string; before: string; after: string }

export const pondWords: PondWord[] = [
  { word: 'read', meaning: 'đọc', before: 'I ', after: ' a book before bed.' },
  { word: 'water', meaning: 'nước', before: 'A glass of ', after: ', please.' },
  { word: 'early', meaning: 'sớm', before: 'She gets up ', after: ' to run.' },
  { word: 'friend', meaning: 'người bạn', before: 'He is my oldest ', after: '.' },
]
