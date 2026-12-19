import { ProjectPage } from './ProjectPage.tsx'
import { HoldTheLine } from './speedrun/HoldTheLine.tsx'
import { LetterRise } from './speedrun/LetterRise.tsx'
import { TypingDrill } from './speedrun/TypingDrill.tsx'

const pictures = { drill: TypingDrill, line: HoldTheLine, letters: LetterRise }

export function SpeedrunEnglishPage() {
  return <ProjectPage slug="speedrun-english" pictures={pictures} />
}
