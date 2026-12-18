// Looks at the flat board from an angle. World units are board pixels, with
// `lift` pointing up off the board toward the viewer.

export type Camera = {
  focusX: number
  focusY: number
  centerX: number
  centerY: number
  zoom: number
  tilt: number
  roll: number
  lens: number
}

export type Projected = { x: number; y: number; scale: number }

// Anything this close to the eye, or behind it, is not drawn.
const NEAREST = 0.18

export function project(camera: Camera, x: number, y: number, lift = 0): Projected | null {
  const fromX = x - camera.focusX
  const fromY = y - camera.focusY
  const turnedX = fromX * Math.cos(camera.roll) - fromY * Math.sin(camera.roll)
  const turnedY = fromX * Math.sin(camera.roll) + fromY * Math.cos(camera.roll)
  const depth = -turnedY * Math.sin(camera.tilt) - lift * Math.cos(camera.tilt)
  const distance = (camera.lens + depth) / camera.lens
  if (distance < NEAREST) return null
  const scale = camera.zoom / distance
  return {
    x: camera.centerX + turnedX * scale,
    y: camera.centerY + (turnedY * Math.cos(camera.tilt) - lift * Math.sin(camera.tilt)) * scale,
    scale,
  }
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

type Frame = { width: number; height: number; boardWidth: number; boardHeight: number }

// `distance` 0 stands close to the light, 1 sees the whole board at once.
export function cameraAt(distance: number, light: { x: number; y: number }, frame: Frame): Camera {
  const { width, height, boardWidth, boardHeight } = frame
  const closeZoom = Math.min(0.92, Math.max(0.7, width / 1300))
  const farTilt = 0.62
  const farZoom = Math.min(
    (width * 0.86) / boardWidth,
    (height * 0.78) / (boardHeight * Math.cos(farTilt)),
  )
  return {
    focusX: mix(light.x, boardWidth / 2, distance),
    focusY: mix(light.y, boardHeight / 2, distance),
    centerX: width / 2,
    centerY: height * mix(0.56, 0.52, distance),
    // Zoom and lens cover a wide range, so they travel on a log scale.
    zoom: closeZoom * (farZoom / closeZoom) ** distance,
    tilt: mix(0.86, farTilt, distance),
    roll: mix(-0.16, -0.06, distance),
    lens: 1500 * (12000 / 1500) ** distance,
  }
}
