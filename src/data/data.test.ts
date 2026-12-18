import { describe, expect, it } from 'vitest'
import * as content from './content.ts'
import * as demos from './demos.ts'

describe('the words on the site', () => {
  it('never uses a long dash', () => {
    expect(JSON.stringify([content, demos])).not.toMatch(/[\u2013\u2014]/)
  })

  it('gives every persona four stories, each from a different piece', () => {
    for (const persona of demos.personas) {
      const sources = persona.stories.map((story) => story.from)
      expect(new Set(sources).size).toBe(4)
      for (const story of persona.stories) {
        expect(Boolean(story.piece) !== Boolean(story.effect)).toBe(true)
      }
      expect(demos.themes.map((theme) => theme.name)).toContain(persona.theme)
    }
  })

  it('shows only logos that are in the public folder', () => {
    const files = Object.keys(import.meta.glob('/public/logos/*.svg'))
    const logos = content.projects.flatMap((project) => project.links.map((link) => link.logo))
    for (const logo of logos) if (logo) expect(files).toContain(`/public${logo.src}`)
    expect(logos.filter(Boolean)).toHaveLength(2)
  })

  it('links only to demos that exist', () => {
    const ids = [demos.boardCopy.id, demos.personaCopy.id]
    for (const project of content.projects) {
      for (const demo of project.demos ?? []) expect(ids).toContain(demo.id)
    }
  })
})
