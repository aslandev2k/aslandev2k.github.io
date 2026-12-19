import { renderToString } from 'react-dom/server'
import { App } from './App.tsx'
import { DemosPage } from './demos/DemosPage.tsx'
import { ProductGoPage } from './demos/ProductGoPage.tsx'
import { SpeedrunEnglishPage } from './demos/SpeedrunEnglishPage.tsx'

// Every prerendered page, keyed by its HTML file inside dist/.
export function renderPages(): Record<string, string> {
  return {
    'index.html': renderToString(<App />),
    'demos/index.html': renderToString(<DemosPage />),
    'demos/product-go/index.html': renderToString(<ProductGoPage />),
    'demos/speedrun-english/index.html': renderToString(<SpeedrunEnglishPage />),
  }
}
