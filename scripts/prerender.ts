// Injects the server-rendered pages into dist/ so that crawlers, link previews
// and visitors without JavaScript get the full content.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const ssrEntry = pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href
const marker = '<!--app-->'

const { renderPages } = (await import(ssrEntry)) as { renderPages: () => Record<string, string> }

for (const [file, html] of Object.entries(renderPages())) {
  const path = resolve(root, 'dist', file)
  const template = await readFile(path, 'utf8')
  if (!template.includes(marker)) {
    throw new Error(`Marker ${marker} not found in dist/${file}`)
  }
  // A function, so a "$" in the page is never read as a replacement pattern.
  await writeFile(
    path,
    template.replace(marker, () => html),
  )
}

await rm(resolve(root, 'dist-ssr'), { recursive: true, force: true })
