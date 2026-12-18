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
// Enough to fill the sheet, like lines written out at school.
const LINES_OF_WORDS = 160
const WAVE = [5, 9, 16, 26, 38, 30, 44, 34, 22, 30, 18, 12, 7, 4]
// Where each extra print of a word lands, a little off the one before.
const PRINTS: [number, number][] = [
  [-0.016, 0.01],
  [0.014, -0.012],
  [0.008, 0.018],
]

const inkStyle = (prints: number) =>
  ({ '--ink-depth': 0.24 + (0.76 * prints) / passes.length }) as CSSProperties

function InkWord({ word, prints }: { word: string; prints: number }) {
  return (
    <span className="ink-print" style={inkStyle(prints)}>
      {PRINTS.slice(0, Math.max(0, prints - 1)).map(([x, y]) => (
        <span
          className="ink-ghost"
          key={x}
          aria-hidden="true"
          style={{ transform: `translate(${x}em, ${y}em)` }}
        >
          {word}
        </span>
      ))}
      {word}
    </span>
  )
}

type SheetProps = { turn: number; typed: number; prints: number; leaving: boolean }

function Sheet({ turn, typed, prints, leaving }: SheetProps) {
  const card = cardOf(turn)
  const done = typed === card.word.length
  const covered = (part: 'meaning' | 'letters') => !done && card.pass.covers.includes(part)
  return (
    <div className="ink-sheet" data-leaving={leaving} aria-hidden="true">
      {done ? (
        <p className="ink-lines" style={{ '--prints': prints } as CSSProperties}>
          {`${card.word} `.repeat(LINES_OF_WORDS)}
        </p>
      ) : null}
      <p className="ink-meaning" lang="vi">
        <span className="ink-cover" data-covered={covered('meaning')}>
          {card.meaning}
        </span>
      </p>
      <p className="ink-word" style={inkStyle(prints + 1)}>
        {done ? (
          <InkWord word={card.word} prints={prints} />
        ) : (
          [...card.word].map((letter, at) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the letters of a word never reorder
              key={at}
              data-letter={at < typed ? 'typed' : covered('letters') ? 'covered' : 'waiting'}
              data-next={at === typed}
            >
              {letter}
            </span>
          ))
        )}
      </p>
      <p className="ink-sound">
        <span className="ink-wave">
          {WAVE.map((height, bar) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing that never reorders
            <i key={bar} style={{ height, animationDelay: `${bar * 45}ms` }} />
          ))}
        </span>
        {card.ipa}
      </p>
      <p className="ink-sentence">
        {card.before}
        <span className="ink-cover" data-covered={covered('letters')}>
          {card.word}
        </span>
        {card.after}
      </p>
    </div>
  )
}

export function InkDrill() {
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
    <div className="ink-drill" ref={rootRef}>
      <label className="ink-stage" data-finished={finished}>
        <input
          className="ink-input"
          value=""
          onChange={type}
          aria-label={`Type the English word for ${card.meaning}`}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <span className="ink-pile" aria-hidden="true" />
        {turn > 0 && !finished ? (
          <Sheet
            key={turn - 1}
            turn={turn - 1}
            typed={cardOf(turn - 1).word.length}
            prints={cardOf(turn - 1).passNumber + 1}
            leaving
          />
        ) : null}
        {finished ? null : (
          <Sheet
            key={turn}
            turn={turn}
            typed={state.typed}
            prints={printsOf(card.index, state)}
            leaving={false}
          />
        )}
        {finished ? (
          <span className="ink-sheet ink-end">
            <span>Five words, four times each.</span>
            <span>Now try to forget one.</span>
          </span>
        ) : null}
        {state.slips > 0 && !finished ? (
          <span className="ink-slip" key={state.slips} aria-hidden="true" />
        ) : null}
      </label>
      <ol className="ink-ledger" aria-label="Words, darker each time they are typed">
        {drillWords.map(({ word }, index) => {
          const prints = printsOf(index, state)
          return (
            <li key={word} data-now={!finished && card.index === index}>
              <InkWord word={word} prints={prints} />
              <span className="ink-tally">
                {passes.map((pass, at) => (
                  <i key={pass.label} data-on={at < prints} />
                ))}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="art-foot">
        <p className="big-count">
          <strong>{printed}</strong>
          <span>
            of {TURNS} repeats.
            <br />
            {finished ? 'Every word is in full ink.' : card.pass.label}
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
