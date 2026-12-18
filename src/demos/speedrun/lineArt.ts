// The pictures of Hold the Line, from the game itself.
const names = [
  'backdrop',
  'airship',
  'airship-left',
  'canopy',
  'crate',
  'crate-warn',
  'player-base',
  'enemy-base',
  'player-dome',
  'enemy-dome',
  'cannon-barrel',
  'cannon-hub',
] as const
export type ArtName = (typeof names)[number]

// Gives each picture once it has arrived, and says when one does.
export function loadArt(onArrival: () => void) {
  const images = new Map<ArtName, HTMLImageElement>()
  for (const name of names) {
    const image = new Image()
    image.onload = () => {
      images.set(name, image)
      onArrival()
    }
    image.src = `/demos-art/line/${name}.webp`
  }
  return images
}
