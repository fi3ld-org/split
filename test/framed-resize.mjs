import assert from 'node:assert/strict'

// Use native Chromium mouse events to vary the release coordinates independently
// of the last move. Playwright's mouse.up() always reuses the last pointer position.
export async function framedResize(page, url) {
  await page.route(url + 'host', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html>
      <body style="margin:0">
        <header style="height:61px">Split</header>
        <iframe src="/" style="display:block;border:0;width:100%;height:calc(100vh - 61px)"></iframe>
      </body>`,
  }))
  await page.goto(url + 'host')
  const demo = page.frameLocator('iframe')
  const columns = demo.getByRole('separator', { name: 'Resize columns' })
  const rows = demo.getByRole('separator', { name: 'Resize right rows' })
  const ratio = async grip => Number(await grip.getAttribute('aria-valuenow'))
  const paint = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const client = await page.context().newCDPSession(page)

  async function press(grip) {
    const box = await grip.boundingBox()
    const x = Math.round(box.x + box.width / 2)
    const y = Math.round(box.y + box.height / 2)
    const send = (type, dx = 0, dy = 0) => client.send('Input.dispatchMouseEvent', {
      type, x: x + dx, y: y + dy, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: type === 'mouseMoved' ? 0 : 1,
    })
    await send('mousePressed')
    return {
      move: (dx, dy) => send('mouseMoved', dx, dy),
      up: (dx, dy) => send('mouseReleased', dx, dy),
    }
  }

  // Capture must follow the cursor across the frame boundary into the host header.
  const start = await ratio(columns)
  let drag = await press(columns)
  await drag.move(125, -460)
  await paint()
  const preview = await ratio(columns)
  assert.ok(preview > start + 5)
  await drag.up()
  await paint()
  assert.equal(await ratio(columns), preview, 'a stale release must not undo the visible preview')
  assert.equal(await demo.locator('[data-resizing]').count(), 0)

  // A real move back to the origin supersedes the earlier preview.
  drag = await press(columns)
  await drag.move(-90, 0)
  await drag.move(0, 0)
  await drag.up()
  await paint()
  assert.equal(await ratio(columns), preview)

  // A quick release may precede the next paint or even the first move event.
  const before = await ratio(rows)
  drag = await press(rows)
  await drag.move(0, -85)
  await drag.up()
  await paint()
  assert.ok(await ratio(rows) < before - 5)
  drag = await press(rows)
  await drag.up(0, 85)
  await paint()
  assert.equal(await ratio(rows), before)

  // Keep the raw preview past the clamp so releasing can still close a pane.
  drag = await press(rows)
  await drag.move(0, 245)
  await demo.locator('[data-split-pane="right-bottom"][data-closing]').waitFor()
  await drag.up()
  await paint()
  assert.equal(await rows.count(), 0)
  assert.equal(await ratio(columns), preview)
  console.log('✓ Framed preview commits, quick release, return to origin and edge closure')
}
