import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createSplit, restoreSplit, openPane, focusPane, movePane, closePane,
  closeColumn, hasDivider, occupiedSlots, resizeSplit, SLOTS,
} from '@fi3ld-org/split/state'

const pair = () => createSplit({ slots: { 'left-top': 'draft', 'right-top': 'proof' } })
const grid = () => openPane(openPane(pair(), 'left-bottom', 'map'), 'right-bottom', 'draft')

test('a pair starts balanced, focusing the first view on the right', () => {
  const state = pair()
  assert.equal(state.focus, 'right-top')
  assert.deepEqual(state.ratios, { vertical: 0.5, left: 0.5, right: 0.5 })
  assert.deepEqual(occupiedSlots(state), ['left-top', 'right-top'])
})

test('duplicates get exact focus, independent replacement and independent dismissal', () => {
  const state = grid()
  assert.equal(state.slots['left-top'], state.slots['right-bottom'])
  assert.equal(state.focus, 'right-bottom')
  const focused = focusPane(state, 'left-top')
  assert.equal(focused.focus, 'left-top')
  const next = closePane(focused, 'right-bottom')
  assert.equal(next.focus, 'left-top')
  assert.equal(next.slots['left-top'], 'draft')
  const replaced = openPane(state, 'left-top', 'outline')
  assert.equal(replaced.slots['right-bottom'], 'draft')
  assert.equal(state.slots['left-top'], 'draft')
})

test('a move fills an empty slot or swaps views without discarding either', () => {
  const moved = movePane(pair(), 'right-top', 'left-bottom')
  assert.deepEqual(occupiedSlots(moved), ['left-top', 'left-bottom'])
  assert.equal(moved.focus, 'left-bottom')
  assert.equal(hasDivider(moved, 'left'), true)
  assert.equal(hasDivider(moved, 'vertical'), false)
  const swapped = movePane(moved, 'left-top', 'left-bottom')
  assert.equal(swapped.slots['left-bottom'], 'draft')
  assert.equal(swapped.slots['left-top'], 'proof')
  assert.equal(swapped.focus, 'left-bottom')
  assert.equal(movePane(swapped, 'right-top', 'left-bottom'), swapped)
})

test('closing a column leaves the surviving stack and bottom identity intact', () => {
  const stacked = closeColumn(grid(), 'left')
  assert.deepEqual(occupiedSlots(stacked), ['right-top', 'right-bottom'])
  const last = closePane(stacked, 'right-top')
  assert.deepEqual(occupiedSlots(last), ['right-bottom'])
  assert.equal(last.focus, 'right-bottom')
  assert.equal(closePane(last, 'right-bottom'), last)
  assert.equal(closeColumn(last, 'right'), last)
  assert.equal(focusPane(last, 'right-top'), last)
  assert.equal(resizeSplit(last, 'right', 0.7), last)
})

test('snapshots preserve exact focus for duplicate IDs and sanitize stale layout data', () => {
  const state = grid()
  assert.deepEqual(restoreSplit(JSON.parse(JSON.stringify(state))), state)
  const restored = restoreSplit({
    slots: { 'left-top': 'draft', 'right-bottom': 'draft' },
    focus: 'right-top', ratios: { vertical: 1, left: -1, right: 'not a number' },
  })
  assert.equal(restored.focus, 'right-bottom')
  assert.deepEqual(restored.ratios, { vertical: 0.9, left: 0.1, right: 0.5 })
})

test('malformed snapshots and blank IDs never produce an empty layout', () => {
  for (const slots of [{}, null, [], { center: 'draft' }, { 'left-top': ' ' },
    { 'left-top': 2 }, { 'left-top': null }, { 'left-top': 'draft', 'third-top': 'proof' }]) {
    assert.equal(restoreSplit({ slots }), null)
    assert.throws(() => createSplit({ slots }), TypeError)
  }
  assert.equal(restoreSplit(null), null)
  assert.throws(() => openPane(pair(), 'right-bottom', ''), TypeError)
})

test('JavaScript callers cannot introduce a fifth slot or an invalid axis', () => {
  const state = pair()
  assert.throws(() => openPane(state, 'center-top', 'extra'), TypeError)
  assert.throws(() => movePane(state, 'left-top', 'third-bottom'), TypeError)
  assert.throws(() => focusPane(state, 'constructor'), TypeError)
  assert.throws(() => resizeSplit(state, 'middle', 0.6), TypeError)
  assert.deepEqual(state, pair())
})

test('each divider resizes only its pair, rejects nonfinite inputs and clamps at 10–90%', () => {
  const state = grid()
  for (const axis of ['vertical', 'left', 'right']) {
    assert.equal(resizeSplit(state, axis, NaN), state)
    assert.equal(resizeSplit(state, axis, Infinity, { collapse: true }), state)
    assert.equal(resizeSplit(state, axis, -2).ratios[axis], 0.1)
    assert.equal(resizeSplit(state, axis, 2).ratios[axis], 0.9)
    assert.deepEqual(resizeSplit(state, axis, 0.38).ratios, { ...state.ratios, [axis]: 0.38 })
  }
})

test('collapse is opt-in and fires strictly beyond the 8% edge threshold', () => {
  const state = grid()
  const release = (axis, ratio) => resizeSplit(state, axis, ratio, { collapse: true })
  assert.equal(release('vertical', 0.08).ratios.vertical, 0.1)
  assert.equal(release('vertical', 0.92).ratios.vertical, 0.9)
  assert.deepEqual(release('vertical', 0.079), closeColumn(state, 'left'))
  assert.deepEqual(release('vertical', 0.921), closeColumn(state, 'right'))
  assert.deepEqual(release('right', 0.07), closePane(state, 'right-top'))
  assert.deepEqual(release('left', 0.95), closePane(state, 'left-bottom'))
})

test('all 15 nonempty layouts preserve focus, identity and immutability through every move and close', () => {
  for (let mask = 1; mask < 16; mask++) {
    const filled = SLOTS.filter((_, i) => mask & (1 << i))
    const slots = Object.fromEntries(filled.map(slot => [slot, slot]))
    for (const focus of filled) {
      const state = createSplit({ slots, focus })
      Object.freeze(state.slots)
      Object.freeze(state.ratios)
      Object.freeze(state)
      for (const from of SLOTS) {
        const closed = closePane(state, from)
        assert.ok(closed.slots[closed.focus])
        for (const slot of filled) {
          if (slot !== from) assert.equal(closed.slots[slot], state.slots[slot])
        }
        for (const to of SLOTS) {
          const moved = movePane(state, from, to)
          assert.deepEqual(Object.values(moved.slots).filter(Boolean).sort(), [...filled].sort())
          assert.ok(moved.slots[moved.focus])
        }
      }
    }
  }
})
