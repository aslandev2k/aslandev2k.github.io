import { describe, expect, it } from 'vitest'
import * as content from './content.ts'
import * as demos from './demos.ts'
import * as personas from './personas.ts'
import * as speedrun from './speedrun.ts'

describe('the words on the site', () => {
  it('never uses a long dash', () => {
    expect(JSON.stringify([content, demos, personas, speedrun])).not.toMatch(/[\u2013\u2014]/)
  })

  it('gives every persona four stories, each from a different piece', () => {
    for (const persona of personas.personas) {
      const sources = persona.stories.map((story) => story.from)
      expect(new Set(sources).size).toBe(4)
      for (const story of persona.stories) {
        expect(Boolean(story.piece) !== Boolean(story.effect)).toBe(true)
      }
      expect(personas.themes.map((theme) => theme.name)).toContain(persona.theme)
    }
  })

  it('shows only logos that are in the public folder', () => {
    const files = Object.keys(import.meta.glob('/public/logos/*.svg'))
    const logos = content.projects.flatMap((project) => project.links.map((link) => link.logo))
    for (const logo of logos) if (logo) expect(files).toContain(`/public${logo.src}`)
    expect(logos.filter(Boolean)).toHaveLength(2)
  })

  it('links every demo from the chapter of its own app', () => {
    const shown = demos.demoApps.flatMap((app) => app.demos.map((demo) => `${app.slug}/${demo.id}`))
    const linked = content.projects.flatMap((project) =>
      (project.demos ?? []).map((demo) => `${project.slug}/${demo.id}`),
    )
    expect(linked).toEqual(shown)
    expect(shown.map((path) => path.split('/')[1])).toEqual([...demos.demoIds])
  })
})
