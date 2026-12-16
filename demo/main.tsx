import { StrictMode, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Split, closePane, createSplit, movePane, occupiedSlots, openPane, SLOTS,
  type Pane, type Slot, type SplitState,
} from '../src/index.js'
import '../style.css'
import { Icon } from './icons.js'
import { Lighthouse } from './Lighthouse.js'
import './style.css'

const views = {
  story: 'Manuscript',
  cover: 'Illustration',
  notes: 'Review notes',
}
const locations: Record<Slot, string> = {
  'left-top': 'Top left', 'left-bottom': 'Bottom left',
  'right-top': 'Top right', 'right-bottom': 'Bottom right',
}

const layouts = {
  compare: { 'left-top': 'story', 'right-top': 'cover' },
  review: { 'left-top': 'story', 'right-top': 'cover', 'right-bottom': 'notes' },
  grid: { 'left-top': 'story', 'left-bottom': 'notes', 'right-top': 'cover', 'right-bottom': 'story' },
} as const

type Layout = keyof typeof layouts

function preset(layout: Layout) {
  const stacked = layout === 'compare' && window.matchMedia('(max-width: 700px)').matches
  return createSplit({
    slots: stacked ? { 'left-top': 'story', 'left-bottom': 'cover' } : layouts[layout],
    focus: 'left-top',
    ratios: layout === 'review' ? { vertical: 0.51, right: 0.61 } : {},
  })
}

function defaultLayout() {
  return preset(window.matchMedia('(max-width: 700px)').matches ? 'compare' : 'review')
}

function nameOf(view: string) {
  return views[view as keyof typeof views]
}

function PaneBar({ pane, state, change }: {
  pane: Pane
  state: SplitState
  change: (next: SplitState) => void
}) {
  const { slot, view } = pane
  const name = nameOf(view)
  const free = SLOTS.find(key => !state.slots[key])
  const canClose = occupiedSlots(state).length > 1

  return (
    <div className="pane-bar">
      <label className="picker" title="Change view">
        <Icon name={view as keyof typeof views}/>
        <span>{name}</span>
        <Icon name="down" size={14}/>
        <select aria-label="Change view" value={view}
          onChange={event => change(openPane(state, slot, event.target.value))}>
          {Object.entries(views).map(([id, title]) => <option value={id} key={id}>{title}</option>)}
        </select>
      </label>
      <div className="pane-tools">
        <button type="button" disabled={!free} aria-label="Duplicate pane"
          title={free ? 'Duplicate pane' : 'All four slots are in use'}
          onClick={() => free && change(openPane(state, free, view))}>
          <Icon name="copy" size={17}/>
        </button>
        <label className="move" title="Move or swap pane">
          <Icon name="move" size={17}/>
          <select aria-label="Move or swap pane" value=""
            onChange={event => change(movePane(state, slot, event.target.value as Slot))}>
            <option value="" disabled>Move or swap…</option>
            {SLOTS.filter(key => key !== slot).map(key => (
              <option key={key} value={key}>
                {locations[key]} {state.slots[key] ? `· swap with ${nameOf(state.slots[key])}` : '· move here'}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={!canClose} title={canClose ? 'Close pane' : 'Last pane'}
          aria-label="Close pane" onClick={() => change(closePane(state, slot))}>
          <Icon name="close"/>
        </button>
      </div>
    </div>
  )
}

const opening = `The lighthouse looks smaller from the water. By the time I reach the foot of the stairs, it has swallowed half the sky.

A small brass key hangs from a nail beside the door. Mara takes it down and waves me up the spiral staircase.

At dusk, she winds the clock below the lens. Eight brass teeth slide past a line of blue paint. She stops at the ninth and tilts her head, listening.

“Listen,” she says. “You hear the light before you see it.”

She opens a narrow door. We step out onto the balcony and lean against the rail. From here the harbour fits in the palm of my hand.

Below us, the tide has folded the path back into the sea. For a moment there is only the turn of the gears. Then the glass fills with gold.

I count the seconds it takes the beam to find the little boat that brought me here. Four to reach the bow. Another four to lose it again.`

function Manuscript({ text, edit }: { text: string; edit: (text: string) => void }) {
  return (
    <article className="manuscript">
      <h2>The last light at North Point</h2>
      <div className="copy" data-copy={text + ' '}>
        <textarea spellCheck={false} aria-label="Edit manuscript" value={text}
          onChange={event => edit(event.target.value)}/>
      </div>
    </article>
  )
}

const initialNotes = [
  { text: 'Open with the view from the water.', done: true },
  { text: 'Check the timing of the beam.', done: false },
  { text: 'Read the final paragraph aloud.', done: false },
]

function Notes({ notes, change }: { notes: typeof initialNotes; change: (notes: typeof initialNotes) => void }) {
  const [draft, setDraft] = useState('')
  return (
    <div className="notes">
      {notes.map(({ text, done }, index) => (
        <label key={index}>
          <input type="checkbox" checked={done}
            onChange={() => change(notes.map((note, i) => i === index ? { ...note, done: !done } : note))}/>
          <span className="box">{done && <Icon name="check" size={14}/>}</span>
          <span>{text}</span>
        </label>
      ))}
      <form onSubmit={event => {
        event.preventDefault()
        if (!draft.trim()) return
        change([...notes, { text: draft.trim(), done: false }])
        setDraft('')
      }}>
        <button type="submit" disabled={!draft.trim()} aria-label="Add note"><Icon name="plus"/></button>
        <input aria-label="New note" placeholder="Add a note…" value={draft}
          onChange={event => setDraft(event.target.value)}/>
      </form>
    </div>
  )
}

function App() {
  const [state, setState] = useState(defaultLayout)
  const [text, setText] = useState(opening)
  const [notes, setNotes] = useState(initialNotes)
  const root = useRef<HTMLElement>(null)
  const returnFocus = useRef(false)

  // After a close or move, keep keyboard navigation in the surviving view.
  function change(next: SplitState) {
    returnFocus.current = next.slots !== state.slots
    setState(next)
  }
  useLayoutEffect(() => {
    if (!returnFocus.current) return
    returnFocus.current = false
    root.current?.querySelector<HTMLSelectElement>('[data-focused] .picker select')?.focus({ preventScroll: true })
  }, [state])

  const active = occupiedSlots(state).join(',')
  return (
    <main ref={root}>
      <header className="toolbar">
        <h1>
          <svg width="23" height="21" viewBox="0 0 35 31" fill="currentColor" aria-hidden="true">
            <rect width="15" height="31" rx="3"/><rect x="19" width="16" height="17" rx="3"/>
            <rect x="19" y="21" width="16" height="10" rx="3"/>
          </svg>
          Split
        </h1>
        <div className="layouts" role="group" aria-label="Layout presets">
          {(Object.keys(layouts) as Layout[]).map(layout => (
            <button type="button" key={layout} onClick={() => setState(preset(layout))}
              aria-pressed={active === occupiedSlots(preset(layout)).join(',')}>
              <Icon name={layout}/>{layout.charAt(0).toUpperCase() + layout.slice(1)}
            </button>
          ))}
        </div>
        <button type="button" className="reset" onClick={() => setState(defaultLayout())}>
          <Icon name="reset" size={17}/>Reset layout
        </button>
      </header>
      <Split state={state} onChange={change} collapseOnDrag label="Editorial workspace"
        getPaneLabel={({ view, slot }) => `${nameOf(view)} · ${locations[slot]}`}>
        {pane => (
          <>
            <PaneBar pane={pane} state={state} change={change}/>
            {pane.view === 'story' && <Manuscript text={text} edit={setText}/>}
            {pane.view === 'cover' && <Lighthouse/>}
            {pane.view === 'notes' && <Notes notes={notes} change={setNotes}/>}
          </>
        )}
      </Split>
      <footer>
        <span><Icon name="drag" size={17}/>Drag a divider to resize. Release at an edge to close.</span>
        <span className="key-help"><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd>Resize<kbd>Esc</kbd>Cancel</span>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
