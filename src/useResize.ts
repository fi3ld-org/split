import { useCallback, useEffect, useRef, useState, type HTMLAttributes, type PointerEvent } from 'react'
import { MAX_RATIO, MIN_RATIO, resizeSplit, SLOTS, type Axis, type SplitState } from './state.js'

interface Drag {
  axis: Axis
  node: HTMLDivElement
  pointerId: number
  origin: number
  span: number
  start: SplitState
  previewRatio: number | null
}

type Pointer = PointerEvent<HTMLDivElement>

function coordinate(event: Pointer, axis: Axis): number {
  return axis === 'vertical' ? event.clientX : event.clientY
}

function current(drag: Drag, state: SplitState) {
  return drag.start.ratios[drag.axis] === state.ratios[drag.axis]
    && SLOTS.every(slot => drag.start.slots[slot] === state.slots[slot])
}

function sample(event: Pointer, drag: Drag): number | null {
  const delta = coordinate(event, drag.axis) - drag.origin
  if (drag.previewRatio === null && Math.abs(delta) < 6) return null
  return drag.start.ratios[drag.axis] + delta / drag.span
}

function keyRatio(key: string, vertical: boolean, ratio: number) {
  if (key === 'Home') return MIN_RATIO
  if (key === 'End') return MAX_RATIO
  const direction = key === (vertical ? 'ArrowLeft' : 'ArrowUp') ? -1
    : key === (vertical ? 'ArrowRight' : 'ArrowDown') ? 1 : 0
  return direction ? (Math.round(ratio * 10000) + 500 * direction) / 10000 : null
}

export function useResize(
  state: SplitState,
  onChange: (state: SplitState) => void,
  collapse: boolean,
) {
  const drag = useRef<Drag | null>(null)
  const [preview, setPreview] = useState<{ axis: Axis; ratio: number } | null>(null)

  const release = useCallback(() => {
    const active = drag.current
    if (!active) return
    drag.current = null
    if (active.node.hasPointerCapture(active.pointerId)) {
      active.node.releasePointerCapture(active.pointerId)
    }
    setPreview(null)
  }, [])

  useEffect(() => {
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('blur', release)
      release()
    }
  }, [release])

  // An external slot change invalidates the drag's coordinate system.
  useEffect(() => {
    if (drag.current && !current(drag.current, state)) release()
  }, [release, state])

  const shown = preview ? resizeSplit(state, preview.axis, preview.ratio) : state
  const pending = preview && collapse
    ? resizeSplit(state, preview.axis, preview.ratio, { collapse: true })
    : shown

  function divider(axis: Axis): HTMLAttributes<HTMLDivElement> {
    const vertical = axis === 'vertical'
    const ratio = state.ratios[axis]
    const owns = (event: Pointer) => drag.current?.pointerId === event.pointerId
      && drag.current.node === event.currentTarget
    const cancel = (event: Pointer) => {
      if (owns(event)) release()
    }
    return {
      role: 'separator',
      tabIndex: 0,
      'aria-orientation': vertical ? 'vertical' : 'horizontal',
      'aria-valuemin': MIN_RATIO * 100,
      'aria-valuemax': MAX_RATIO * 100,
      'aria-valuenow': Number((shown.ratios[axis] * 100).toFixed(1)),
      onPointerDown(event) {
        if (!event.isPrimary || event.button !== 0 || drag.current) return
        const node = event.currentTarget
        const parent = node.parentElement?.getBoundingClientRect()
        const grip = node.getBoundingClientRect()
        if (!parent) return
        const span = vertical ? parent.width - grip.width : parent.height - grip.height
        if (span <= 0) return
        event.preventDefault()
        node.focus({ preventScroll: true })
        node.setPointerCapture(event.pointerId)
        drag.current = {
          axis, node, span, start: state, previewRatio: null,
          origin: coordinate(event, axis), pointerId: event.pointerId,
        }
        setPreview({ axis, ratio })
      },
      onPointerMove(event) {
        const session = drag.current
        if (!session || !owns(event)) return
        const raw = sample(event, session)
        if (raw === null || raw === session.previewRatio) return
        session.previewRatio = raw
        setPreview({ axis, ratio: raw })
      },
      onPointerUp(event) {
        const session = drag.current
        if (!session || !owns(event)) return
        // Commit the last tracked position even if React hasn't painted it yet.
        // Only sample pointerup when no move crossed the drag threshold.
        const raw = session.previewRatio ?? sample(event, session)
        release()
        if (raw === null || !current(session, state)) return
        const next = resizeSplit(state, axis, raw, { collapse })
        if (next !== state) onChange(next)
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onBlur: release,
      onKeyDown(event) {
        if (drag.current) {
          if (event.key === 'Escape') {
            event.preventDefault()
            release()
          }
          return
        }
        const value = keyRatio(event.key, vertical, ratio)
        if (value === null) return
        event.preventDefault()
        const next = resizeSplit(state, axis, value)
        if (next !== state) onChange(next)
      },
    }
  }

  return { shown, pending, divider, dragging: preview?.axis }
}
