import { type RefObject, useEffect, useState } from 'react'

// True while at least `share` of the element is inside the window.
export function useOnScreen(ref: RefObject<HTMLElement | null>, share = 0): boolean {
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting && entry.intersectionRatio >= share),
      { threshold: [0, share] },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, share])

  return onScreen
}
