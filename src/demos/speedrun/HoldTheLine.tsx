import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { ROUNDS } from './line.ts'
import { type LineReport, type LineScene, startLineScene } from './lineScene.ts'
import { SoundButton, say, useVoice } from './voice.tsx'

const opening: LineReport = {
  visitor: false,
  round: 0,
  typed: '',
  reaction: null,
  sentence: false,
}

function statusOf({ round, sentence }: LineReport): string {
  if (sentence) return 'The words are there, so the sentence comes easily.'
  if (round === 0) return `Round 1 of ${ROUNDS}. The answer is on the card.`
  return `Round ${round + 1} of ${ROUNDS}. Faster, and from memory.`
}

export function HoldTheLine() {
  const [report, setReport] = useState(opening)
  const [typed, setTyped] = useState('')
  const [playing, setPlaying] = useState(false)
  const { soundOn, toggleSound } = useVoice()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const sceneRef = useRef<LineScene | null>(null)
  const soundRef = useRef(soundOn)
  const onScreen = useOnScreen(canvasRef, 0.35)
  soundRef.current = soundOn

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const reducedMotion = prefersReducedMotion()
    const scene = startLineScene(canvas, {
      reducedMotion,
      onReport: setReport,
      onCatch: (word) => soundRef.current && say(word),
    })
    sceneRef.current = scene
    setPlaying(!reducedMotion)
    return () => {
      scene?.stop()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => sceneRef.current?.setActive(onScreen), [onScreen])
  useEffect(() => sceneRef.current?.setPlaying(playing), [playing])

  function takeOver() {
    setPlaying(true)
    if (report.visitor) return
    setTyped('')
    sceneRef.current?.restart(true)
  }

  function type(event: ChangeEvent<HTMLInputElement>) {
    // The learner can be back at the keys while the field still has focus.
    if (!report.visitor) {
      takeOver()
      return
    }
    const next = event.target.value
    setTyped(sceneRef.current?.answer(next) ? '' : next)
  }

  function showLearner() {
    inputRef.current?.blur()
    setTyped('')
    setPlaying(true)
    sceneRef.current?.restart(false)
  }

  return (
    <div className="line-art">
      <div className="line-sky">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="A night sky. Parachutes carry Vietnamese meanings down, and each one bursts when its English word is typed. Every round the same words are caught higher up."
        />
        <input
          ref={inputRef}
          className="line-input"
          value={report.visitor ? typed : report.typed}
          onFocus={takeOver}
          onChange={type}
          placeholder="Type here"
          aria-label="Type the English word of a falling meaning"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      <div className="art-foot">
        <p className="big-count line-count">
          <strong>{report.reaction === null ? '...' : (report.reaction / 1000).toFixed(1)}</strong>
          <span>
            seconds from meaning to word.
            <br />
            {statusOf(report)}
          </span>
        </p>
        <div className="art-buttons">
          <button className="button" type="button" onClick={() => setPlaying((now) => !now)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <SoundButton soundOn={soundOn} onToggle={() => toggleSound('hope')} />
          <button
            className="button button-primary"
            type="button"
            onClick={() =>
              report.visitor ? showLearner() : inputRef.current?.focus({ preventScroll: true })
            }
          >
            {report.visitor ? 'Watch it played' : 'Play it yourself'}
          </button>
        </div>
      </div>
    </div>
  )
}
