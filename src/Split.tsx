'use client'

import { Fragment, useId, type ReactNode } from 'react'
import { COLUMN_SLOTS, focusPane, hasDivider, type Axis, type Column, type Slot, type SplitState } from './state.js'
import { useResize } from './useResize.js'

export interface Pane {
  view: string
  slot: Slot
  focused: boolean
}

export interface SplitProps {
  state: SplitState
  onChange: (next: SplitState) => void
  children: (pane: Pane) => ReactNode
  /** Drag past 8% or 92% and release to close that side. Defaults to false. */
  collapseOnDrag?: boolean
  className?: string
  label?: string
  getPaneLabel?: (pane: Pane) => string
  getDividerLabel?: (axis: Axis) => string
}

const columns: Column[] = ['left', 'right']

function tracks(ratio: number) {
  return `minmax(0, ${ratio}fr) var(--split-gap, 12px) minmax(0, ${1 - ratio}fr)`
}

export function Split({
  state,
  onChange,
  children,
  collapseOnDrag = false,
  className,
  label = 'Split view',
  getPaneLabel = ({ view, slot }) => `${view} (${slot})`,
  getDividerLabel = axis => axis === 'vertical' ? 'Resize columns' : `Resize ${axis} rows`,
}: SplitProps) {
  const id = useId()
  const { shown, pending, divider, dragging } = useResize(state, onChange, collapseOnDrag)
  const paired = hasDivider(state, 'vertical')

  function focus(slot: Slot) {
    const next = focusPane(state, slot)
    if (next !== state) onChange(next)
  }

  function separator(axis: Axis, leading: Column | Slot) {
    return (
      <div
        {...divider(axis)}
        aria-label={getDividerLabel(axis)}
        aria-controls={`${id}-${leading}`}
        data-split-divider={axis}
        data-dragging={dragging === axis || undefined}
      />
    )
  }

  return (
    <div
      data-split-root=""
      data-resizing={dragging}
      className={className}
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: paired ? tracks(shown.ratios.vertical) : 'minmax(0, 1fr)' }}
    >
      {columns.map(column => {
        const slots = COLUMN_SLOTS[column]
        if (!slots.some(slot => state.slots[slot])) return null
        const stacked = hasDivider(state, column)
        return (
          <Fragment key={column}>
            <div
              id={`${id}-${column}`}
              data-split-column={column}
              style={{ gridTemplateRows: stacked ? tracks(shown.ratios[column]) : 'minmax(0, 1fr)' }}
            >
              {slots.map(slot => {
                const view = state.slots[slot]
                if (view === null) return null
                const pane = { slot, view, focused: state.focus === slot }
                return (
                  <Fragment key={slot}>
                    <div
                      id={`${id}-${slot}`}
                      data-split-pane={slot}
                      data-focused={pane.focused || undefined}
                      data-closing={pending.slots[slot] === null || undefined}
                      role="group"
                      aria-label={getPaneLabel(pane)}
                      onPointerDownCapture={() => focus(slot)}
                      onFocusCapture={() => focus(slot)}
                    >
                      <Fragment key={view}>{children(pane)}</Fragment>
                    </div>
                    {stacked && slot === slots[0] && separator(column, slot)}
                  </Fragment>
                )
              })}
            </div>
            {paired && column === 'left' && separator('vertical', 'left')}
          </Fragment>
        )
      })}
    </div>
  )
}
