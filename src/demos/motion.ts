// Motion is optional on this page: nothing plays by itself when the visitor's
// system asks for less of it.
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
