import type { FigureKey } from '../data/content.ts'
import { DotField } from '../figure/DotField.tsx'

// The fixed half of the page where the dots live. It is decoration for the
// text beside it, so assistive technology skips it.
export function Stage({ figure }: { figure: FigureKey }) {
  return (
    <div className="stage" aria-hidden="true">
      <DotField figure={figure} />
    </div>
  )
}
