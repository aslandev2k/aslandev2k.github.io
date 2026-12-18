import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { type BoardScene, lightSize, startBoardScene } from './boardScene.ts'
import { CARD_HEIGHT, CARD_WIDTH, GAP, TOTAL_CARDS } from './cards.ts'

const OPENING_VIEW_MS = 1300
const KEY_STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-(CARD_WIDTH + GAP), 0],
  ArrowRight: [CARD_WIDTH + GAP, 0],
  ArrowUp: [0, -(CARD_HEIGHT + GAP)],
  ArrowDown: [0, CARD_HEIGHT + GAP],
}

const cardsInLight =
  ((lightSize(1200).width + GAP) / (CARD_WIDTH + GAP)) *
  ((lightSize(1200).height + GAP) / (CARD_HEIGHT + GAP))

const formatCount = (value: number) => value.toLocaleString('en-US')

export function BoardArt() {
  const [drawn, setDrawn] = useState(cardsInLight)
  const [playing, setPlaying] = useState(false)
  const [far, setFar] = useState(true)
  const [flood, setFlood] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<BoardScene | null>(null)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const openedRef = useRef(false)
  const onScreen = useOnScreen(canvasRef, 0.25)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const reducedMotion = prefersReducedMotion()
    const scene = startBoardScene(canvas, { reducedMotion, onCount: setDrawn })
    sceneRef.current = scene
    if (reducedMotion) {
      openedRef.current = true
      setFar(false)
    } else {
      setPlaying(true)
    }
    return () => {
      scene?.stop()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => sceneRef.current?.setActive(onScreen), [onScreen])
  useEffect(() => sceneRef.current?.setPlaying(playing), [playing])
  useEffect(() => sceneRef.current?.setFar(far), [far])
  useEffect(() => sceneRef.current?.setFlood(flood), [flood])

  // Opens on all 1,000 frames, then comes down to the light.
  useEffect(() => {
    if (!onScreen || openedRef.current) return
    const timer = window.setTimeout(() => {
      openedRef.current = true
      setFar(false)
    }, OPENING_VIEW_MS)
    return () => window.clearTimeout(timer)
  }, [onScreen])

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    lastPointRef.current = { x: event.clientX, y: event.clientY }
    setPlaying(false)
  }

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    const last = lastPointRef.current
    if (!last) return
    sceneRef.current?.drag(event.clientX - last.x, event.clientY - last.y)
    lastPointRef.current = { x: event.clientX, y: event.clientY }
  }

  function endDrag() {
    lastPointRef.current = null
  }

  function handleKey(event: KeyboardEvent<HTMLCanvasElement>) {
    const step = KEY_STEPS[event.key]
    if (!step) return
    event.preventDefault()
    setPlaying(false)
    sceneRef.current?.nudge(...step)
  }

  return (
    <div className="board-art">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A sheet of 1,000 empty card frames. A window of light moves over it, and only the frames it touches fill with their cards. Use the arrow keys to move the light."
        tabIndex={0}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKey}
      />
      <div className="board-art-foot">
        <p className="big-count" data-flood={flood}>
          <strong>{formatCount(drawn)}</strong>
          <span>
            of {formatCount(TOTAL_CARDS)} cards drawn.
            <br />
            {drawn === TOTAL_CARDS
              ? 'This is the slow way.'
              : `The other ${formatCount(TOTAL_CARDS - drawn)} are only frames.`}
          </span>
        </p>
        <div className="art-buttons">
          <button className="button" type="button" onClick={() => setPlaying((now) => !now)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            className="button"
            type="button"
            onClick={() => {
              openedRef.current = true
              setFar((now) => !now)
            }}
          >
            {far ? 'Come closer' : 'Step back'}
          </button>
          <button
            className="button button-primary"
            type="button"
            aria-pressed={flood}
            onClick={() => setFlood((now) => !now)}
          >
            {flood ? 'Draw only what is seen' : 'Draw all 1,000'}
          </button>
        </div>
      </div>
    </div>
  )
}
