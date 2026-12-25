import { describe, expect, it } from 'vitest'
import { profile, projects, speedrunSite } from '../data/content.ts'
import { demoApps, demoPath, movedDemo } from '../data/demos.ts'
import { renderPages } from '../entry-server.tsx'

const origin = 'https://aslandev2k.github.io'

const templates = import.meta.glob<string>(['/index.html', '/demos/**/index.html'], {
  eager: true,
  query: '?raw',
  import: 'default',
})

// The old address of the Speedrun English demos.
const redirect = Object.values(
  import.meta.glob<string>('/public/demos/speedrun-english/index.html', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
)[0]

const crawlerFiles = import.meta.glob<string>(['/public/sitemap.xml', '/public/robots.txt'], {
  eager: true,
  query: '?raw',
  import: 'default',
})

const address = (file: string) => `/${file.replace('index.html', '')}`

const pages = new Map(
  Object.entries(renderPages()).map(([file, html]) => [
    address(file),
    new DOMParser().parseFromString(html, 'text/html'),
  ]),
)

const page = (path: string) => {
  const found = pages.get(path)
  if (!found) throw new Error(`No page at ${path}`)
  return found
}

const demosOn = (path: string) => [...page(path).querySelectorAll('.demo')].map((demo) => demo.id)
const linksOn = (path: string) =>
  [...page(path).querySelectorAll('a')].map((link) => link.getAttribute('href') ?? '')

describe('the demo pages', () => {
  it('have an HTML file each, with an address of its own', () => {
    expect(Object.keys(templates).sort()).toEqual(
      [...pages.keys()].map((p) => `${p}index.html`).sort(),
    )
    for (const [file, html] of Object.entries(templates)) {
      const url = `${origin}${file.replace('index.html', '')}`
      expect(html).toContain(`<link rel="canonical" href="${url}" />`)
      expect(html).toContain(`<meta property="og:url" content="${url}" />`)
    }
  })

  it('show the demos of one project only', () => {
    for (const app of demoApps) {
      expect(demosOn(demoPath(app.slug))).toEqual(app.demos.map((demo) => demo.id))
    }
  })

  it('run no demo on the page that lists the projects', () => {
    expect(demosOn('/demos/')).toEqual([])
    expect(page('/demos/').querySelector('canvas')).toBeNull()
  })

  it('lead to each other, to the list and to the portfolio', () => {
    for (const path of ['/demos/', ...demoApps.map((app) => demoPath(app.slug))]) {
      const links = linksOn(path)
      expect(links).toContain('/')
      for (const app of demoApps) expect(links).toContain(demoPath(app.slug))
      if (path !== '/demos/') expect(links).toContain('/demos/')
    }
  })

  it('send visitors to the website of Speedrun English, and draw no demo of it', () => {
    for (const path of pages.keys()) expect(linksOn(path), path).toContain(speedrunSite)
    const chapter = projects.find((project) => project.slug === 'speedrun-english')
    expect(chapter?.links[0].href).toBe(speedrunSite)
    expect(chapter?.demos).toBeUndefined()
    expect(redirect).toContain(`content="0; url=${speedrunSite}"`)
    expect(redirect).toContain(`<a href="${speedrunSite}">`)
  })

  it('mark the project a visitor is looking at', () => {
    for (const app of demoApps) {
      const current = page(demoPath(app.slug)).querySelectorAll('[aria-current="page"]')
      expect([...current].map((link) => link.textContent)).toEqual([app.name])
    }
  })
})

it('has no link inside the site that leads nowhere', () => {
  for (const path of pages.keys()) {
    for (const href of linksOn(path)) {
      if (!/^[/#]/.test(href)) continue
      const [to, part] = href.split('#')
      const target = page(to || path)
      if (part) expect(target.getElementById(part), `${href} on ${path}`).not.toBeNull()
    }
  }
})

it('sends the links of the old single page to the new ones', () => {
  expect(movedDemo('#product-go')).toBe('/demos/product-go/')
  expect(movedDemo('#persona')).toBe('/demos/product-go/#persona')
  expect(movedDemo('')).toBeUndefined()
  expect(movedDemo('#projects')).toBeUndefined()
})

describe('what a search engine reads', () => {
  it('lists every page in the sitemap, and nothing else', () => {
    const sitemap = crawlerFiles['/public/sitemap.xml']
    const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])
    expect(listed.sort()).toEqual([...pages.keys()].map((path) => `${origin}${path}`).sort())
  })

  it('finds the sitemaps of the portfolio and of Speedrun English', () => {
    const robots = crawlerFiles['/public/robots.txt']
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`)
    expect(robots).toContain(`Sitemap: ${speedrunSite}sitemap.xml`)
  })

  it('ties the name to the handle, in the title, the data and the page', () => {
    const home = new DOMParser().parseFromString(templates['/index.html'], 'text/html')
    expect(home.title).toContain('Nguyen Tien Dat (aslandev2k)')
    const data = JSON.parse(
      home.querySelector('script[type="application/ld+json"]')?.textContent ?? '',
    )
    const person = data['@graph'][1].mainEntity
    expect(person.alternateName).toBe('aslandev2k')
    expect(person.sameAs).toContain(profile.github)
    expect(page('/').querySelector('#contact')?.textContent).toContain('github.com/aslandev2k')
  })
})
