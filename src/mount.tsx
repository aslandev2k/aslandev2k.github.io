import '@fontsource/fraunces/latin-600.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/geist'
import '@fontsource-variable/jetbrains-mono'
import './styles/global.css'
import { type ReactNode, StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'

export function mount(page: ReactNode) {
  const container = document.getElementById('root')
  if (!container) throw new Error('Root element not found')

  const app = <StrictMode>{page}</StrictMode>
  // The production HTML is prerendered, the dev server starts from an empty root.
  if (container.firstElementChild) {
    hydrateRoot(container, app)
  } else {
    flushSync(() => createRoot(container).render(app))
    // The browser looked for the #part of the address while the root was empty.
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }
}
