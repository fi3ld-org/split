/** A slot identifies one mounted view. Several slots may show the same document. */
export const SLOTS = Object.freeze(['left-top', 'left-bottom', 'right-top', 'right-bottom'] as const)
export type Slot = (typeof SLOTS)[number]
export type Column = 'left' | 'right'
/** The vertical divider controls the two columns. Each column has its own row divider. */
export type Axis = 'vertical' | Column
export type Ratios = Readonly<Record<Axis, number>>
export type Views = Readonly<Record<Slot, string | null>>

export interface SplitState {
  readonly slots: Views
  readonly focus: Slot
  readonly ratios: Ratios
}

export interface SplitOptions {
  slots: Partial<Views>
  focus?: Slot
  ratios?: Partial<Ratios>
}

export const COLUMN_SLOTS = {
  left: ['left-top', 'left-bottom'],
  right: ['right-top', 'right-bottom'],
} as const satisfies Record<Column, readonly [Slot, Slot]>

export const MIN_RATIO = 0.1
export const MAX_RATIO = 0.9
export const CLOSE_THRESHOLD = 0.08

function checkSlot(slot: Slot) {
  if (!SLOTS.includes(slot)) throw new TypeError('Unknown pane slot.')
}

function checkColumn(column: Column) {
  if (column !== 'left' && column !== 'right') throw new TypeError('Unknown column.')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isView(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function occupiedSlots(state: SplitState): Slot[] {
  return SLOTS.filter(slot => state.slots[slot] !== null)
}

function findFocus(slots: Views, requested: unknown): Slot | undefined {
  const preferred = SLOTS.find(slot => slot === requested && slots[slot] !== null)
  return preferred
    ?? COLUMN_SLOTS.right.find(slot => slots[slot] !== null)
    ?? COLUMN_SLOTS.left.find(slot => slots[slot] !== null)
}

function clamp(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(MIN_RATIO, Math.min(MAX_RATIO, value))
    : fallback
}

/** Read parsed JSON. Unknown slots and invalid IDs invalidate the snapshot. */
export function restoreSplit(input: unknown): SplitState | null {
  if (!isRecord(input) || !isRecord(input.slots)) return null
  const slots: Record<Slot, string | null> = {
    'left-top': null, 'left-bottom': null, 'right-top': null, 'right-bottom': null,
  }
  for (const [key, view] of Object.entries(input.slots)) {
    if (!SLOTS.includes(key as Slot) || (view !== null && !isView(view))) return null
    slots[key as Slot] = view
  }
  const focus = findFocus(slots, input.focus)
  if (!focus) return null
  const ratios = isRecord(input.ratios) ? input.ratios : {}
  return {
    slots,
    focus,
    ratios: {
      vertical: clamp(ratios.vertical, 0.5),
      left: clamp(ratios.left, 0.5),
      right: clamp(ratios.right, 0.5),
    },
  }
}

/** Create a layout with at least one nonblank view ID. */
export function createSplit(options: SplitOptions): SplitState {
  const state = restoreSplit(options)
  if (!state) throw new TypeError('Expected one to four valid slots with nonblank view IDs.')
  return state
}

export function focusPane(state: SplitState, slot: Slot): SplitState {
  checkSlot(slot)
  return state.focus === slot || !state.slots[slot] ? state : { ...state, focus: slot }
}

/** Opening into an occupied slot replaces only that view. Duplicate IDs are intentional. */
export function openPane(state: SplitState, slot: Slot, view: string): SplitState {
  checkSlot(slot)
  if (!isView(view)) throw new TypeError('Expected a nonblank view ID.')
  if (state.slots[slot] === view) return focusPane(state, slot)
  return { ...state, slots: { ...state.slots, [slot]: view }, focus: slot }
}

/** Move into an empty slot or swap with its occupant. Focus follows the source. */
export function movePane(state: SplitState, from: Slot, to: Slot): SplitState {
  checkSlot(from)
  checkSlot(to)
  const view = state.slots[from]
  if (!view || from === to) return state
  return { ...state, slots: { ...state.slots, [from]: state.slots[to], [to]: view }, focus: to }
}

function without(state: SplitState, removed: readonly Slot[]): SplitState {
  if (removed.every(slot => !state.slots[slot])) return state
  const slots = { ...state.slots }
  for (const slot of removed) slots[slot] = null
  // A bottom view stays in its own slot even when it fills the whole workspace.
  const focus = findFocus(slots, state.focus)
  return focus ? { ...state, slots, focus } : state
}

export function closePane(state: SplitState, slot: Slot): SplitState {
  checkSlot(slot)
  return without(state, [slot])
}

export function closeColumn(state: SplitState, column: Column): SplitState {
  checkColumn(column)
  return without(state, COLUMN_SLOTS[column])
}

export function hasDivider(state: SplitState, axis: Axis): boolean {
  if (axis !== 'vertical') checkColumn(axis)
  const filled = (slot: Slot) => state.slots[slot] !== null
  return axis === 'vertical'
    ? COLUMN_SLOTS.left.some(filled) && COLUMN_SLOTS.right.some(filled)
    : COLUMN_SLOTS[axis].every(filled)
}

/** Pass an unclamped pointer ratio and opt into collapse only on release. */
export function resizeSplit(
  state: SplitState,
  axis: Axis,
  ratio: number,
  options: { collapse?: boolean } = {},
): SplitState {
  if (!hasDivider(state, axis) || !Number.isFinite(ratio)) return state
  if (options.collapse && (ratio < CLOSE_THRESHOLD || ratio > 1 - CLOSE_THRESHOLD)) {
    const leading = ratio < CLOSE_THRESHOLD
    return axis === 'vertical'
      ? closeColumn(state, leading ? 'left' : 'right')
      : closePane(state, COLUMN_SLOTS[axis][leading ? 0 : 1])
  }
  const next = clamp(ratio, state.ratios[axis])
  if (next === state.ratios[axis]) return state
  return { ...state, ratios: { ...state.ratios, [axis]: next } }
}
