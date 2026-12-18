import { act } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { mount } from './mount.tsx'

const page = (
  <main>
    <section id="first" />
    <section id="second" />
  </main>
)

let scrolledTo: string[] = []

function open(hash: string, prerendered = '') {
  scrolledTo = []
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolledTo.push(this.id)
  }
  document.body.innerHTML = `<div id="root">${prerendered}</div>`
  window.history.replaceState(null, '', `/${hash}`)
  act(() => mount(page))
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
})

it('goes to the part in the address when the root starts empty', () => {
  open('#second')
  expect(scrolledTo).toEqual(['second'])
})

it('stays at the top without a part, or with one that does not exist', () => {
  open('')
  expect(scrolledTo).toEqual([])
  open('#nowhere')
  expect(scrolledTo).toEqual([])
})

it('leaves a prerendered page to the browser', () => {
  open('#second', '<main><section id="first"></section><section id="second"></section></main>')
  expect(scrolledTo).toEqual([])
})
