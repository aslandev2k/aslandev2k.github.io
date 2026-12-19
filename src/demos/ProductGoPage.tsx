import { BoardArt } from './board/BoardArt.tsx'
import { ProjectPage } from './ProjectPage.tsx'
import { PersonaStudio } from './persona/PersonaStudio.tsx'

const pictures = { board: BoardArt, persona: PersonaStudio }

export function ProductGoPage() {
  return <ProjectPage slug="product-go" pictures={pictures} />
}
