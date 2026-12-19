import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  type BlockId,
  blockIds,
  blockNames,
  type Persona,
  personas,
  type Theme,
  themes,
} from '../../data/personas.ts'
import { useOnScreen } from '../../hooks/useOnScreen.ts'
import { prefersReducedMotion } from '../motion.ts'
import { BlockContent } from './BlockContent.tsx'
import { flyDots } from './flyDots.ts'
import { Phone } from './Phone.tsx'
import { Portrait } from './Portrait.tsx'
import { type Box, COLUMN_UNITS, type ColumnCount, closestIndex, insertAt, pack } from './pack.ts'

const NARROW_SHEET = 480
const DRAG_THRESHOLD = 5

type Spot = { x: number; y: number }
// `index` is where the block would land, or null while it is off the page.
type Drag = { block: BlockId; spot: Spot; index: number | null; auto: boolean }
type Press = { block: BlockId; startX: number; startY: number; moved: boolean }

function themeOf(persona: Persona): Theme {
  return themes.find((theme) => theme.name === persona.theme) ?? themes[0]
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

const units = (value: number) => `calc(var(--u) * ${value})`

function boxStyle(box: Box): CSSProperties {
  return {
    left: units(box.x),
    top: units(box.y),
    width: units(box.width),
    height: units(box.height),
  }
}

export function PersonaStudio() {
  const [persona, setPersona] = useState(personas[0])
  const [placed, setPlaced] = useState<readonly BlockId[]>(blockIds)
  const [theme, setTheme] = useState(themeOf(personas[0]))
  const [columns, setColumns] = useState<ColumnCount>(3)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [cursor, setCursor] = useState<(Spot & { pressed: boolean }) | null>(null)
  const [playing, setPlaying] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const pressRef = useRef<Press | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const skipClickRef = useRef(false)
  const playedRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const previousRef = useRef({ placed, persona })
  const sheetOnScreen = useOnScreen(sheetRef, 0.4)

  // With a drag in progress the page shows the block where it would land.
  const shownOrder = useMemo(() => {
    if (!drag) return placed
    if (drag.index === null) return placed.filter((block) => block !== drag.block)
    return insertAt(placed, drag.block, drag.index)
  }, [placed, drag])
  const layout = useMemo(() => pack(shownOrder, columns), [shownOrder, columns])
  const fullHeight = useMemo(() => pack(blockIds, columns).height, [columns])

  const find = useCallback(
    (selector: string) => rootRef.current?.querySelector(selector) ?? null,
    [],
  )

  const toSpot = useCallback((clientX: number, clientY: number): Spot => {
    const rect = rootRef.current?.getBoundingClientRect()
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) }
  }, [])

  const updateDrag = useCallback((next: Drag | null) => {
    dragRef.current = next
    setDrag(next)
  }, [])

  const choosePersona = useCallback((next: Persona) => {
    setPersona(next)
    setTheme(themeOf(next))
  }, [])

  const place = useCallback((block: BlockId, index: number) => {
    setPlaced((current) => insertAt(current, block, index))
  }, [])

  const remove = useCallback((block: BlockId) => {
    setPlaced((current) => current.filter((other) => other !== block))
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setPlaying(false)
    setCursor(null)
    if (dragRef.current?.auto) updateDrag(null)
  }, [updateDrag])

  // ---------- Plays by itself ----------

  const play = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    const { signal } = controller
    abortRef.current = controller

    const spotOf = (selector: string): Spot => {
      const rect = find(selector)?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return toSpot(rect.left + rect.width / 2, rect.top + rect.height / 2)
    }
    const click = async (selector: string, action: () => void) => {
      setCursor({ ...spotOf(selector), pressed: false })
      await wait(620, signal)
      setCursor({ ...spotOf(selector), pressed: true })
      action()
      await wait(220, signal)
      setCursor({ ...spotOf(selector), pressed: false })
    }

    setPlaying(true)
    choosePersona(personas[0])
    setTheme(themes[0])
    setPlaced([])
    setCursor({ ...spotOf('[data-sheet]'), pressed: false })

    try {
      await wait(500, signal)
      for (const [index, block] of blockIds.entries()) {
        const chip = `[data-chip="${block}"]`
        setCursor({ ...spotOf(chip), pressed: false })
        await wait(460, signal)

        const chipSpot = spotOf(chip)
        setCursor({ ...chipSpot, pressed: true })
        updateDrag({ block, spot: chipSpot, index, auto: true })
        await wait(90, signal)

        const landing = spotOf(`[data-block="${block}"]`)
        setCursor({ ...landing, pressed: true })
        updateDrag({ block, spot: landing, index, auto: true })
        await wait(560, signal)

        updateDrag(null)
        place(block, index)
        setCursor({ ...landing, pressed: false })
        const makesStory = personas[0].stories.some((story) => story.from === block)
        await wait(makesStory ? 1000 : 160, signal)
      }
      await click('[data-theme="Rose"]', () => setTheme(themes[1]))
      await wait(500, signal)
      await click('[data-theme="Garden"]', () => setTheme(themes[2]))
      await wait(2600, signal)
      for (const next of [...personas.slice(1), personas[0]]) {
        await click(`[data-persona="${next.id}"]`, () => choosePersona(next))
        await wait(3400, signal)
      }
      stop()
    } catch {
      // Stopped by the visitor or by leaving the page.
    }
  }, [choosePersona, find, place, stop, toSpot, updateDrag])

  useEffect(() => {
    if (!prefersReducedMotion()) {
      setPlaced([])
      setTheme(themes[0])
    }
    return () => abortRef.current?.abort()
  }, [])

  useEffect(() => {
    if (!sheetOnScreen || playedRef.current || prefersReducedMotion()) return
    playedRef.current = true
    void play()
  }, [sheetOnScreen, play])

  function takeOver(event: { target: EventTarget }) {
    playedRef.current = true
    if (!playing) return
    if (event.target instanceof Element && event.target.closest('[data-play]')) return
    stop()
  }

  // ---------- Page size ----------

  useEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return
    const observer = new ResizeObserver(() => {
      setColumns(sheet.clientWidth < NARROW_SHEET ? 2 : 3)
    })
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [])

  // ---------- Dots from a new block to its story and the phone ----------

  useEffect(() => {
    const previous = previousRef.current
    previousRef.current = { placed, persona }
    const root = rootRef.current
    if (!root || previous.persona !== persona || prefersReducedMotion()) return
    for (const story of persona.stories) {
      if (!placed.includes(story.from) || previous.placed.includes(story.from)) continue
      const block = find(`[data-block="${story.from}"]`)
      const card = find(`[data-story="${story.id}"]`)
      const phone = find('.phone')
      if (!block || !card || !phone) continue
      flyDots(root, block, card)
      flyDots(root, card, phone, 520)
    }
  }, [placed, persona, find])

  // ---------- Dragging by hand ----------

  useEffect(() => {
    const handleMove = (event: globalThis.PointerEvent) => {
      const press = pressRef.current
      if (!press) return
      const distance = Math.hypot(event.clientX - press.startX, event.clientY - press.startY)
      if (!press.moved && distance < DRAG_THRESHOLD) return
      press.moved = true
      const sheet = sheetRef.current
      if (!sheet) return
      const rect = sheet.getBoundingClientRect()
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      const unit = rect.width / (columns * COLUMN_UNITS)
      const point = {
        x: (event.clientX - rect.left) / unit,
        y: (event.clientY - rect.top) / unit,
      }
      updateDrag({
        block: press.block,
        spot: toSpot(event.clientX, event.clientY),
        index: inside ? closestIndex(placed, press.block, point, columns) : null,
        auto: false,
      })
    }

    const handleUp = (event: globalThis.PointerEvent) => {
      const press = pressRef.current
      pressRef.current = null
      const current = dragRef.current
      if (!press?.moved || !current || current.auto) return
      // The browser sends a click right after this, which is not a tap.
      skipClickRef.current = true
      window.setTimeout(() => {
        skipClickRef.current = false
      })
      updateDrag(null)
      if (event.type === 'pointercancel') return
      if (current.index === null) remove(current.block)
      else place(current.block, current.index)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
    }
  }, [columns, placed, place, remove, toSpot, updateDrag])

  function press(event: PointerEvent<HTMLElement>, block: BlockId) {
    if (event.button !== 0) return
    pressRef.current = { block, startX: event.clientX, startY: event.clientY, moved: false }
  }

  function pressBlock(event: PointerEvent<HTMLElement>, block: BlockId) {
    // A finger on the poster scrolls the page, so there a block is only tapped off.
    if (event.pointerType === 'touch') return
    if ((event.target as Element).closest('button')) return
    press(event, block)
  }

  function toggleChip(block: BlockId) {
    if (skipClickRef.current) return
    if (placed.includes(block)) remove(block)
    else place(block, placed.length)
  }

  // ---------- Page ----------

  const doneStories = persona.stories.filter((story) => placed.includes(story.from))
  const complete = placed.length === blockIds.length
  const sheetColors = {
    '--sheet-background': theme.background,
    '--sheet-title': theme.title,
    '--sheet-text': theme.text,
    '--sheet-columns': columns,
  } as CSSProperties
  const ghostBox = drag ? pack([drag.block], columns).boxes.get(drag.block) : undefined
  const unitPixels = (sheetRef.current?.clientWidth ?? 0) / (columns * COLUMN_UNITS)

  return (
    <div
      className="studio"
      ref={rootRef}
      style={sheetColors}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
    >
      <fieldset className="studio-people">
        <legend className="caption">One shop, three customers</legend>
        {personas.map((option) => (
          <button
            key={option.id}
            type="button"
            data-persona={option.id}
            aria-pressed={option.id === persona.id}
            onClick={() => choosePersona(option)}
          >
            <Portrait persona={option.id} />
            <span>
              <b>
                {option.name}, {option.age}
              </b>
              {option.hook}
            </span>
          </button>
        ))}
      </fieldset>

      <div className="studio-tools">
        <p className="caption">What the team knows</p>
        <ul className="pieces">
          {blockIds.map((block) => (
            <li key={block}>
              <button
                type="button"
                data-chip={block}
                aria-pressed={placed.includes(block)}
                onPointerDown={(event) => press(event, block)}
                onClick={() => toggleChip(block)}
              >
                {blockNames[block]}
              </button>
            </li>
          ))}
        </ul>
        <p className="caption">Paint</p>
        <div className="paints">
          {themes.map((option) => (
            <button
              key={option.name}
              type="button"
              data-theme={option.name}
              aria-label={`${option.name} colors`}
              aria-pressed={option === theme}
              onClick={() => setTheme(option)}
            >
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <path
                  fill={option.background}
                  d="M31 4c14-1 25 9 25 23 0 17-10 29-27 28C13 55 4 44 5 29 6 14 16 5 31 4z"
                />
                <path fill={option.title} d="M22 19c8-3 15 2 15 10s-7 12-14 9-9-16-1-19z" />
                <circle fill={option.text} cx="42" cy="39" r="5" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="sheet-wrap">
        <div
          className="sheet"
          data-sheet
          data-over={drag !== null && drag.index !== null}
          ref={sheetRef}
        >
          <span className="sheet-wipe" key={`${theme.background}${theme.title}`} />
          <div
            className="sheet-page"
            data-columns={columns}
            style={{ height: units(Math.max(fullHeight, layout.height)) }}
          >
            {shownOrder.length === 0 ? (
              <p className="sheet-empty">Drag the first piece here</p>
            ) : null}
            {/* A stable order in the DOM lets every block glide to its new place. */}
            {blockIds.map((block) => {
              const box = layout.boxes.get(block)
              if (!box) return null
              return (
                <article
                  key={block}
                  className="block"
                  data-block={block}
                  data-landing={drag?.block === block}
                  style={boxStyle(box)}
                  aria-label={blockNames[block]}
                  onPointerDown={(event) => pressBlock(event, block)}
                >
                  <BlockContent block={block} persona={persona} />
                  <button
                    type="button"
                    className="block-back"
                    aria-label={`Take ${blockNames[block]} off the page`}
                    onClick={() => remove(block)}
                  >
                    <svg viewBox="0 0 10 10" aria-hidden="true">
                      <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" />
                    </svg>
                  </button>
                </article>
              )
            })}
          </div>
        </div>
        <div className="sheet-foot">
          <button
            className="button"
            type="button"
            data-play
            onClick={() => {
              playedRef.current = true
              if (playing) stop()
              else void play()
            }}
          >
            {playing ? 'Stop' : 'Watch it build'}
          </button>
          <output aria-live={playing ? 'off' : 'polite'}>
            {complete
              ? `${persona.name} is ready. ${doneStories.length} stories written.`
              : `${placed.length} of ${blockIds.length} pieces on the page. ${doneStories.length} of ${persona.stories.length} stories written.`}
          </output>
        </div>
      </div>

      <div className="studio-phone">
        <p className="caption">The app they get</p>
        <Phone persona={persona} isOn={(story) => placed.includes(story.from)} />
      </div>

      <div className="studio-stories">
        <p className="caption">The stories that follow</p>
        <ol>
          {persona.stories.map((story) => {
            const done = placed.includes(story.from)
            return (
              <li key={story.id} data-story={story.id} data-done={done}>
                {done ? (
                  <>
                    <p className="story-from">From {blockNames[story.from]}</p>
                    <p className="story-text">
                      As {persona.name}, I want <em>{story.want}</em>, so that {story.reason}.
                    </p>
                  </>
                ) : (
                  <p className="story-waiting">{blockNames[story.from]}</p>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      {drag && ghostBox ? (
        <div
          className="ghost"
          data-auto={drag.auto}
          aria-hidden="true"
          style={
            {
              '--u': `${unitPixels}px`,
              width: units(ghostBox.width),
              height: units(ghostBox.height),
              transform: `translate(${drag.spot.x}px, ${drag.spot.y}px) translate(-50%, -50%) rotate(-2deg)`,
            } as CSSProperties
          }
        >
          <BlockContent block={drag.block} persona={persona} />
        </div>
      ) : null}
      {cursor ? (
        <div
          className="autopilot"
          data-pressed={cursor.pressed}
          aria-hidden="true"
          style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 2l15 11-7 1.2L8.5 21z" />
          </svg>
        </div>
      ) : null}
    </div>
  )
}
