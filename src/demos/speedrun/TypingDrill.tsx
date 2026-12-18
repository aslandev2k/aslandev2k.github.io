import {
  type ChangeEvent,
  type CSSProperties,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import { drillWords } from '../../data/speedrun.ts'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { cardOf, drill, drillStart, isFinished, isTyped, passes, printsOf, TURNS } from './drill.ts'
import { SoundButton, say, useVoice } from './voice.tsx'

const END_MS = 4200
const WAVE = [5, 9, 16, 26, 38, 30, 44, 34, 22, 30, 18, 12, 7, 4]
// Where every finished word stays, in hundredths of the dark around the card.
const PLACES: [number, number][] = [
  [9, 14],
  [88, 70],
  [24, 6],
  [79, 86],
  [7, 46],
  [93, 22],
  [13, 76],
  [63, 5],
  [90, 47],
  [28, 82],
  [5, 30],
  [80, 11],
  [8, 62],
  [94, 60],
  [43, 8],
  [92, 35],
  [17, 88],
  [95, 81],
  [15, 24],
  [60, 82],
]

const placeOf = (turn: number) => {
  const [x, y] = PLACES[turn]
  return {
    '--x': x,
    '--y': y,
    '--slim-x': 11 + (turn % 5) * 19.5,
    '--slim-y': [3.5, 9, 79.5, 85][Math.floor(turn / 5)],
  }
}

// How brightly a word shines after so many repeats.
const glowOf = (prints: number) => ({ '--glow': prints / passes.length })

// The repeats so far, left shining in the dark.
function Echoes({ turns }: { turns: number }) {
  return (
    <div className="drill-echoes" aria-hidden="true">
      {Array.from({ length: turns }, (_, turn) => {
        const { word, passNumber } = cardOf(turn)
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: an echo never moves to another turn
            key={turn}
            style={{ ...placeOf(turn), ...glowOf(passNumber + 1) } as CSSProperties}
          >
            <i style={{ animationDelay: `${-turn * 0.9}s` }}>{word}</i>
          </span>
        )
      })}
    </div>
  )
}

type CardProps = { turn: number; typed: number; prints: number; leaving: boolean }

function Card({ turn, typed, prints, leaving }: CardProps) {
  const card = cardOf(turn)
  const done = typed === card.word.length
  const covered = (part: 'meaning' | 'letters') => !done && card.pass.covers.includes(part)
  return (
    <div
      className="drill-card"
      data-leaving={leaving}
      data-done={done}
      aria-hidden="true"
      style={{ ...placeOf(turn), ...glowOf(prints) } as CSSProperties}
    >
      <p className="drill-meaning" lang="vi">
        <span className="drill-cover" data-covered={covered('meaning')}>
          {card.meaning}
        </span>
      </p>
      <p className="drill-sentence">
        {card.before}
        <span className="drill-cover" data-covered={covered('letters')}>
          {card.word}
        </span>
        {card.after}
      </p>
      <p className="drill-sound">
        {card.ipa}
        <span className="drill-wave">
          {WAVE.map((height, bar) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing that never reorders
            <i key={bar} style={{ height, animationDelay: `${bar * 45}ms` }} />
          ))}
        </span>
      </p>
      <span className="drill-beam" />
      <p className="drill-word">
        {[...card.word].map((letter, at) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the letters of a word never reorder
            key={at}
            data-letter={at < typed ? 'typed' : covered('letters') ? 'covered' : 'waiting'}
            data-next={at === typed}
          >
            {letter}
          </span>
        ))}
      </p>
    </div>
  )
}

export function TypingDrill() {
  const [state, send] = useReducer(drill, drillStart)
  const [playing, setPlaying] = useState(false)
  const { soundOn, toggleSound } = useVoice()
  const rootRef = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(rootRef, 0.35)

  const finished = isFinished(state)
  const turn = Math.min(state.turn, TURNS - 1)
  const card = cardOf(turn)
  const printed = state.turn + (isTyped(state) ? 1 : 0)

  useEffect(() => setPlaying(!prefersReducedMotion()), [])

  useEffect(() => {
    if (!onScreen) return
    let wait: number
    let step: () => void
    if (isFinished(state)) {
      if (!playing) return
      wait = END_MS
      step = () => send({ type: 'restart' })
    } else {
      const { word, pass } = cardOf(state.turn)
      if (isTyped(state)) {
        wait = pass.restMs
        step = () => send({ type: 'next' })
      } else {
        if (!playing) return
        wait = state.typed === 0 ? pass.lookMs : pass.letterMs
        step = () => send({ type: 'key', key: word[state.typed] })
      }
    }
    const timer = window.setTimeout(step, wait)
    return () => window.clearTimeout(timer)
  }, [state, playing, onScreen])

  // Every new card says its word, as its sound is never covered.
  useEffect(() => {
    if (soundOn && onScreen && !finished) say(cardOf(turn).word)
  }, [turn, soundOn, onScreen, finished])

  function type(event: ChangeEvent<HTMLInputElement>) {
    setPlaying(false)
    if (finished) {
      send({ type: 'restart' })
      return
    }
    for (const key of event.target.value) send({ type: 'key', key })
  }

  return (
    <div className="drill-art" ref={rootRef}>
      <div className="drill-stage" data-finished={finished}>
        <label className="drill-field">
          <input
            className="drill-input"
            value=""
            onChange={type}
            aria-label={`Type the English word for ${card.meaning}`}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <Echoes turns={Math.min(state.turn, TURNS)} />
          {finished ? null : <span className="drill-pile" aria-hidden="true" />}
          {turn > 0 && !finished ? (
            <Card
              key={turn - 1}
              turn={turn - 1}
              typed={cardOf(turn - 1).word.length}
              prints={cardOf(turn - 1).passNumber + 1}
              leaving
            />
          ) : null}
          {finished ? null : (
            <Card
              key={turn}
              turn={turn}
              typed={state.typed}
              prints={printsOf(card.index, state)}
              leaving={false}
            />
          )}
          {finished ? (
            <span className="drill-end">
              <span>Five words, four times each.</span>
              <span>Now try to forget one.</span>
            </span>
          ) : null}
          {state.slips > 0 && !finished ? (
            <span className="drill-slip" key={state.slips} aria-hidden="true" />
          ) : null}
        </label>
        <ol className="drill-ledger" aria-label="Words, brighter each time they are typed">
          {drillWords.map(({ word }, index) => {
            const prints = printsOf(index, state)
            return (
              <li
                key={word}
                data-now={!finished && card.index === index}
                style={glowOf(prints) as CSSProperties}
              >
                {word}
                <span className="drill-tally">
                  {passes.map((pass, at) => (
                    <i key={pass.label} data-on={at < prints} />
                  ))}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="art-foot">
        <p className="big-count">
          <strong>{printed}</strong>
          <span>
            of {TURNS} repeats.
            <br />
            {finished ? 'Every word shines by itself.' : card.pass.label}
          </span>
        </p>
        <div className="art-buttons">
          <button className="button" type="button" onClick={() => setPlaying((now) => !now)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <SoundButton soundOn={soundOn} onToggle={() => toggleSound(card.word)} />
        </div>
      </div>
    </div>
  )
}
