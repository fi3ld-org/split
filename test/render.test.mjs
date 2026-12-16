import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSplit, Split } from '@fi3ld-org/split'

test('the React entry renders without a DOM and names dividers and duplicate views separately', () => {
  const state = createSplit({
    slots: { 'left-top': 'draft', 'right-top': 'art', 'right-bottom': 'draft' },
    ratios: { vertical: 0.4, right: 0.65 },
  })
  const html = renderToStaticMarkup(createElement(Split, {
    state, onChange: () => assert.fail('Unexpected change'),
    children: ({ view }) => view,
  }))
  assert.match(html, /aria-label="draft \(left-top\)"/)
  assert.match(html, /aria-label="draft \(right-bottom\)"/)
  assert.match(html, /aria-valuenow="40"/)
  assert.match(html, /aria-valuenow="65"/)
  assert.equal(html.match(/role="separator"/g).length, 2)
})
