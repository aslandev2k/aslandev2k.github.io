import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { createPond, isSpelled, litDrops, nextDrop, play, wordOf } from './pond.ts'
import { SoundButton, say, useVoice } from './voice.tsx'

const READ_MS = 1500
const LIGHT_MS = 1100
const LETTER_MS = 480
const REST_MS = 2400

// Where the sixteen drops float, in hundredths of the pond: eight across on a
// wide screen, four across on a phone. The shifts keep them from lining up.
const SHIFTS = [0, 34, 12, 46, 22, 4, 40, 16, 30, 8, 44, 20, 2, 36, 14, 28]
const spots = SHIFTS.map((shift, at) => ({
  '--wide-x': `${9 + (at % 8) * 11.7 + (at >= 8 ? 2 : -2)}%`,
  '--wide-y': `${shift / 6 + (at >= 8 ? 83 : 60)}%`,
  '--slim-x': `${15 + (at % 4) * 23 + (Math.floor(at / 4) % 2 ? 3 : -2)}%`,
  '--slim-y': `${shift / 10 + 52 + Math.floor(at / 4) * 12}%`,
  '--bob': `${-(at * 0.7).toFixed(1)}s`,
}))

export function LetterPond() {
  const [pond, send] = useReducer(play, undefined, createPond)
  const [playing, setPlaying] = useState(false)
  const { soundOn, toggleSound } = useVoice()
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(rootRef, 0.35)

  const { word, meaning, before, after } = wordOf(pond)
  const spelled = isSpelled(pond)
  const lit = litDrops(pond)

  useEffect(() => setPlaying(!prefersReducedMotion()), [])

  useEffect(() => {
    if (!onScreen) return
    let wait = REST_MS
    let step = () => send({ type: 'next' })
    if (!isSpelled(pond)) {
      if (!playing) return
      if (pond.hint) {
        wait = pond.picked.length === 0 ? LIGHT_MS : LETTER_MS
        const drop = nextDrop(pond)
        step = () => drop && send({ type: 'drop', id: drop.id })
      } else {
        wait = READ_MS
        step = () => send({ type: 'hint' })
      }
    }
    const timer = window.setTimeout(step, wait)
    return () => window.clearTimeout(timer)
  }, [pond, playing, onScreen])

  // The word is heard once it is spelled.
  useEffect(() => {
    if (spelled && soundOn) say(word)
  }, [spelled, soundOn, word])

  function typeLetter(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (!/^[a-z]$/i.test(event.key)) return
    event.preventDefault()
    setPlaying(false)
    send({ type: 'letter', letter: event.key })
  }

  function takeDrop(id: number) {
    setPlaying(false)
    send({ type: 'drop', id })
    // Stays in the pond when the drop itself goes, so the keys keep working.
    stageRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className="pond-art" ref={rootRef}>
      {/* biome-ignore lint/a11y/useSemanticElements: a playing field, not a set of form fields */}
      <div
        className="pond"
        ref={stageRef}
        role="group"
        aria-label={`Spell the English word for ${meaning}. Type its letters, or press them.`}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes the typed letters
        tabIndex={0}
        onKeyDown={typeLetter}
      >
        <div className="pond-clues" key={pond.turn}>
          <p className="pond-meaning" lang="vi">
            {meaning}
          </p>
          <p className="pond-sentence">
            {before}
            <span data-filled={spelled}>{spelled ? word : '\u00a0'}</span>
            {after}
          </p>
        </div>
        <div className="pond-slots" aria-hidden="true">
          {[...word].map((_, at) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: the places of a word never reorder
              key={at}
              data-next={at === pond.picked.length}
              style={{ '--slot': at - (word.length - 1) / 2 } as CSSProperties}
            />
          ))}
        </div>
        <div className="pond-water" aria-hidden="true">
          <svg viewBox="0 0 1200 24" preserveAspectRatio="none">
            <title>Water</title>
            <path d="M0 12 Q 75 2 150 12 T 300 12 T 450 12 T 600 12 T 750 12 T 900 12 T 1050 12 T 1200 12" />
          </svg>
        </div>
        {pond.drops.map((drop, at) => {
          const slot = pond.picked.indexOf(drop.id)
          const refused = pond.refused.id === drop.id ? pond.refused.times : 0
          return (
            <button
              key={drop.id}
              type="button"
              className="pond-drop"
              data-picked={slot >= 0}
              data-lit={lit.has(drop.id)}
              data-done={slot >= 0 && spelled}
              aria-disabled={slot >= 0}
              onClick={() => takeDrop(drop.id)}
              style={
                {
                  ...spots[at],
                  '--slot': slot - (word.length - 1) / 2,
                  '--late': `${(at % 5) * 70}ms`,
                } as CSSProperties
              }
            >
              <span key={refused} data-refused={refused > 0}>
                {drop.letter}
              </span>
            </button>
          )
        })}
      </div>
      <div className="art-foot">
        <p className="pond-status" aria-live={playing ? 'off' : 'polite'}>
          {spelled
            ? `${meaning}: ${word}.`
            : pond.hint
              ? 'The right letters are lit. Put them in order.'
              : 'A meaning, a sentence, and one place for each letter.'}
        </p>
        <div className="art-buttons">
          <button className="button" type="button" onClick={() => setPlaying((now) => !now)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <SoundButton soundOn={soundOn} onToggle={() => toggleSound(word)} />
          <button
            className="button button-primary"
            type="button"
            onClick={() => {
              setPlaying(false)
              send({ type: 'hint' })
              stageRef.current?.focus({ preventScroll: true })
            }}
          >
            Give me a hint
          </button>
        </div>
      </div>
    </div>
  )
}
