import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import { framedResize } from './framed-resize.mjs'
import { withDemo } from './server.mjs'

const pane = (page, slot) => page.locator(`[data-split-pane="${slot}"]`)
const ratio = async grip => Number(await grip.getAttribute('aria-valuenow'))
const button = (root, name) => root.getByRole('button', { name, exact: true })
const active = async page => page.locator('[data-split-pane][data-focused]').getAttribute('data-split-pane')

async function center(locator) {
  const box = await locator.boundingBox()
  assert.ok(box)
  return [box.x + box.width / 2, box.y + box.height / 2]
}

async function startDrag(page, grip) {
  const [x, y] = await center(grip)
  await page.mouse.move(x, y)
  await page.mouse.down()
  return async (dx, dy) => {
    await page.mouse.move(x + dx, y + dy)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
}

async function inspect(page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  assert.deepEqual(report.violations.map(v => [v.id, v.nodes.map(n => n.target)]), [])
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
}

async function desktop(page) {
  const columns = page.getByRole('separator', { name: 'Resize columns' })
  const rows = page.getByRole('separator', { name: 'Resize right rows' })
  const root = page.getByRole('group', { name: 'Editorial workspace' })
  const story = pane(page, 'left-top')
  const cover = pane(page, 'right-top')
  const notes = pane(page, 'right-bottom')
  await inspect(page)
  assert.equal(await root.getByRole('separator').count(), 2)
  assert.equal(await columns.getAttribute('aria-orientation'), 'vertical')
  assert.equal(await rows.getAttribute('aria-orientation'), 'horizontal')
  assert.equal(await columns.evaluate(el => document.getElementById(el.getAttribute('aria-controls')).dataset.splitColumn), 'left')
  assert.equal(await ratio(columns), 51)
  await story.getByRole('textbox').focus()
  await page.keyboard.press('Tab')
  assert.ok(await columns.evaluate(el => el === document.activeElement))
  await columns.press('ArrowRight')
  assert.equal(await ratio(columns), 56)
  await columns.press('ArrowDown')
  assert.equal(await ratio(columns), 56)
  await columns.press('Home')
  assert.equal(await ratio(columns), 10)
  await columns.press('End')
  assert.equal(await ratio(columns), 90)
  await rows.press('ArrowUp')
  assert.equal(await ratio(rows), 56)
  assert.equal(await ratio(columns), 90)
  await button(page, 'Reset layout').click()
  console.log('✓ Accessible separators, keyboard orientation and limits, initial axe checks')

  let move = await startDrag(page, columns)
  await move(4, 0)
  assert.equal(await ratio(columns), 51)
  await move(128, 0)
  assert.ok(await ratio(columns) > 59)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await ratio(columns), 51)

  move = await startDrag(page, rows)
  await move(0, -80)
  await page.mouse.up()
  assert.ok(await ratio(rows) < 54)
  assert.equal(await ratio(columns), 51)

  move = await startDrag(page, columns)
  await move(190, 0)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  assert.equal(await ratio(columns), 51)
  move = await startDrag(page, columns)
  await columns.evaluate(el => el.addEventListener('pointermove', event => {
    el.releasePointerCapture(event.pointerId)
  }, { once: true }))
  await move(-90, 0)
  await move(-100, 0)
  await page.mouse.up()
  assert.equal(await ratio(columns), 51)
  console.log('✓ Pointer threshold, preview, Escape, blur and lost capture rollback, row commit')

  const newNote = notes.getByRole('textbox', { name: 'New note' })
  await newNote.fill('Check the last line.')
  await newNote.press('Enter')
  const check = notes.getByRole('checkbox', { name: 'Check the last line.' })
  await check.check()
  assert.equal(await active(page), 'right-bottom')
  const retained = await newNote.elementHandle()
  await button(cover, 'Close pane').click()
  assert.equal(await rows.count(), 0)
  assert.equal(await active(page), 'right-bottom')
  assert.ok(await retained.evaluate(el => el.isConnected))
  assert.ok(await check.isChecked())
  assert.ok(await notes.getByRole('combobox', { name: 'Change view' }).evaluate(el => el === document.activeElement))
  await button(story, 'Close pane').click()
  assert.equal(await columns.count(), 0)
  assert.ok(await retained.evaluate(el => el.isConnected))
  assert.ok(await button(notes, 'Close pane').isDisabled())
  console.log('✓ Closing neighbors retains the same mounted bottom view and returns keyboard focus')

  await button(page, 'Reset layout').click()
  await button(story, 'Duplicate pane').click()
  const duplicate = pane(page, 'left-bottom')
  assert.equal(await active(page), 'left-bottom')
  const edit = duplicate.getByRole('textbox')
  const draft = await edit.inputValue()
  await edit.fill('Revised opening.\n\n' + draft)
  assert.equal(await story.getByRole('textbox').inputValue(), 'Revised opening.\n\n' + draft)
  await duplicate.locator('article').evaluate(el => { el.scrollTop = 90 })
  assert.equal(await story.locator('article').evaluate(el => el.scrollTop), 0)
  const editor = await edit.elementHandle()
  await button(story, 'Close pane').click()
  assert.ok(await editor.evaluate(el => el.isConnected))
  assert.equal(await duplicate.locator('article').evaluate(el => el.scrollTop), 90)
  await duplicate.getByRole('combobox', { name: 'Move or swap pane' }).selectOption('right-top')
  assert.equal(await active(page), 'right-top')
  assert.ok(await duplicate.getByRole('img').isVisible())
  assert.equal(await cover.getByRole('textbox').inputValue(), 'Revised opening.\n\n' + draft)
  await duplicate.getByRole('combobox', { name: 'Change view' }).selectOption('notes')
  assert.ok(await duplicate.getByRole('checkbox', { name: 'Check the last line.' }).isChecked())
  console.log('✓ Shared document edits, independent scroll, slot swap and view replacement')

  await button(page, 'Grid').click()
  assert.equal(await root.getByRole('separator').count(), 3)
  const before = await root.boundingBox()
  move = await startDrag(page, columns)
  await move(-before.width * 0.48, 0)
  assert.equal(await root.locator('[data-closing]').count(), 2)
  assert.equal(await root.locator('[data-split-pane]').count(), 4)
  await move(0, 0)
  assert.equal(await root.locator('[data-closing]').count(), 0)
  await move(-before.width * 0.48, 0)
  await page.mouse.up()
  assert.equal(await columns.count(), 0)
  assert.equal(await rows.count(), 1)
  move = await startDrag(page, rows)
  await move(0, -before.height * 0.48)
  await page.mouse.up()
  assert.equal(await active(page), 'right-bottom')
  assert.equal(await root.getByRole('separator').count(), 0)
  console.log('✓ Edge preview can be reversed, releasing closes only the intended side')
}

async function mobile(page) {
  await inspect(page)
  const separators = page.getByRole('separator')
  assert.equal(await separators.count(), 1)
  await button(page, 'Grid').tap()
  await page.getByRole('button', { name: 'Grid', pressed: true }).waitFor()
  assert.equal(await separators.count(), 3)
  await inspect(page)
  await button(page, 'Compare').tap()
  await page.getByRole('button', { name: 'Compare', pressed: true }).waitFor()
  assert.equal(await separators.count(), 1)

  const rows = page.getByRole('separator', { name: 'Resize left rows' })
  const client = await page.context().newCDPSession(page)
  const touch = (type, x, y) => client.send('Input.dispatchTouchEvent', {
    type, touchPoints: x === undefined ? [] : [{ x, y }],
  })
  const [x, y] = await center(rows)
  await touch('touchStart', x, y)
  await touch('touchMove', x, y + 100)
  await page.waitForFunction(() => document.querySelector('[role=separator]').ariaValueNow !== '50')
  await touch('touchCancel')
  await page.waitForFunction(() => document.querySelector('[role=separator]').ariaValueNow === '50')
  await touch('touchStart', x, y)
  await touch('touchMove', x, y + 70)
  await touch('touchEnd')
  assert.ok(await ratio(rows) > 58)
  console.log('✓ Touch drag, native pointer cancellation, phone layouts and axe checks')
}

await withDemo(async (browser, url) => {
  const errors = []
  async function visit(options) {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(5000)
    await page.goto(url)
    await page.getByRole('group', { name: 'Editorial workspace' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    return page
  }
  const page = await visit({ viewport: { width: 1440, height: 854 } })
  if (process.argv.includes('--screenshot')) {
    await page.screenshot({ path: 'docs/preview.png' })
    const phone = await visit({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await phone.screenshot({ path: 'docs/mobile.png' })
    console.log('Saved docs/preview.png and docs/mobile.png')
  } else {
    await desktop(page)
    await framedResize(await visit({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 }), url)
    await mobile(await visit({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }))
  }
  assert.deepEqual(errors, [])
})
