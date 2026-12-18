import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import { seaWords } from '../../data/speedrun.ts'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { createSea, isSpelled, litDrops, nextDrop, play, wordOf } from './sea.ts'
import { SoundButton, say, useVoice } from './voice.tsx'

const READ_MS = 1500
const LIGHT_MS = 1100
const LETTER_MS = 480
const REST_MS = 2400

// Where the sixteen letters float, in hundredths of the sea: eight across on a
// wide screen, four across on a phone. The shifts keep them from lining up.
const SHIFTS = [0, 34, 12, 46, 22, 4, 40, 16, 30, 8, 44, 20, 2, 36, 14, 28]
const spots = SHIFTS.map((shift, at) => ({
  '--wide-x': `${11 + (at % 8) * 11 + (at >= 8 ? 2 : -2)}%`,
  '--wide-y': `${shift / 6 + (at >= 8 ? 80 : 58)}%`,
  '--slim-x': `${15 + (at % 4) * 23 + (Math.floor(at / 4) % 2 ? 3 : -2)}%`,
  '--slim-y': `${shift / 12 + 54 + Math.floor(at / 4) * 12}%`,
  '--near': 0.86 + ((at * 7) % 5) * 0.045,
  '--bob': `${-(at * 0.7).toFixed(1)}s`,
}))

const SHAFTS = ['a', 'b', 'c'] as const
// The same scatter on every visit: across, size, seconds to the surface, start.
const BUBBLES = Array.from({ length: 24 }, (_, at) => ({
  key: at,
  ring: at % 3 === 0,
  style: {
    '--across': `${(at * 37 + 5) % 100}%`,
    '--bubble': `${at % 3 === 0 ? 12 + ((at * 5) % 19) : 3 + (at % 4)}px`,
    '--climb': `${11 + ((at * 11) % 13)}s`,
    '--start': `${-((at * 17) % 24)}s`,
  } as CSSProperties,
}))
const WAKE = [0, 1, 2, 3, 4]
const SPARKS = Array.from({ length: 18 }, (_, at) => {
  const angle = (at / 18) * Math.PI * 2 + (at % 2) * 0.2
  const far = 130 + ((at * 47) % 120)
  return {
    '--to-x': `${Math.round(Math.cos(angle) * far * 1.5)}px`,
    '--to-y': `${Math.round(Math.sin(angle) * far)}px`,
  } as CSSProperties
})

export function LetterRise() {
  const [sea, send] = useReducer(play, undefined, createSea)
  const [playing, setPlaying] = useState(false)
  const { soundOn, toggleSound } = useVoice()
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(rootRef, 0.35)

  const { word, meaning, before, after } = wordOf(sea)
  const spelled = isSpelled(sea)
  const lit = litDrops(sea)
  // Every letter lets in more light, from the deep to just under the surface.
  const light = ((sea.turn % seaWords.length) + sea.picked.length / word.length) / seaWords.length

  useEffect(() => setPlaying(!prefersReducedMotion()), [])

  useEffect(() => {
    if (!onScreen) return
    let wait = REST_MS
    let step = () => send({ type: 'next' })
    if (!isSpelled(sea)) {
      if (!playing) return
      if (sea.hint) {
        wait = sea.picked.length === 0 ? LIGHT_MS : LETTER_MS
        const drop = nextDrop(sea)
        step = () => drop && send({ type: 'drop', id: drop.id })
      } else {
        wait = READ_MS
        step = () => send({ type: 'hint' })
      }
    }
    const timer = window.setTimeout(step, wait)
    return () => window.clearTimeout(timer)
  }, [sea, playing, onScreen])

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
    // Stays in the sea when the drop itself goes, so the keys keep working.
    stageRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className="sea-art" ref={rootRef}>
      {/* biome-ignore lint/a11y/useSemanticElements: a playing field, not a set of form fields */}
      <div
        className="sea"
        ref={stageRef}
        role="group"
        aria-label={`Spell the English word for ${meaning}. Type its letters, or press them.`}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes the typed letters
        tabIndex={0}
        onKeyDown={typeLetter}
        data-hinted={sea.hint && !spelled}
        style={{ '--light': light.toFixed(3) } as CSSProperties}
      >
        <div className="sea-water" aria-hidden="true">
          {SHAFTS.map((shaft) => (
            <i key={shaft} className="sea-shaft" data-shaft={shaft} />
          ))}
          {BUBBLES.map(({ key, ring, style }) => (
            <i key={key} className="sea-bubble" data-ring={ring} style={style} />
          ))}
        </div>
        <div className="sea-clues" key={sea.turn}>
          <p className="sea-meaning" lang="vi">
            {meaning}
          </p>
          <p className="sea-sentence">
            {before}
            <span data-filled={spelled}>{spelled ? word : '\u00a0'}</span>
            {after}
          </p>
        </div>
        <div className="sea-slots" aria-hidden="true">
          {[...word].map((_, at) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: the places of a word never reorder
              key={at}
              data-state={
                spelled
                  ? 'right'
                  : at === sea.picked.length
                    ? 'next'
                    : at < sea.picked.length
                      ? 'filled'
                      : 'empty'
              }
              style={{ '--slot': at - (word.length - 1) / 2 } as CSSProperties}
            />
          ))}
        </div>
        {spelled ? (
          <div className="sea-burst" aria-hidden="true">
            <b />
            <b />
            {SPARKS.map((style, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing that never reorders
              <i key={at} style={style} />
            ))}
          </div>
        ) : null}
        {sea.drops.map((drop, at) =>
          sea.picked.includes(drop.id) ? (
            <span key={drop.id} className="sea-wake" style={spots[at] as CSSProperties}>
              {WAKE.map((bubble) => (
                <i key={bubble} />
              ))}
            </span>
          ) : null,
        )}
        {sea.drops.map((drop, at) => {
          const slot = sea.picked.indexOf(drop.id)
          const refused = sea.refused.id === drop.id ? sea.refused.times : 0
          return (
            <button
              key={drop.id}
              type="button"
              className="sea-drop"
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
        <p className="sea-status" aria-live={playing ? 'off' : 'polite'}>
          {spelled
            ? `${meaning}: ${word}.`
            : sea.hint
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
