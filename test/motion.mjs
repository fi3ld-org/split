import { writeFile } from 'node:fs/promises'
import gif from 'gifenc'
import { PNG } from 'pngjs'
import { withDemo } from './server.mjs'

await withDemo(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1120, height: 735 }, deviceScaleFactor: 0.8 })
  await page.goto(url)
  await page.getByRole('group', { name: 'Editorial workspace' }).waitFor()
  const encoder = gif.GIFEncoder()
  let palette
  let previous

  async function frame(delay) {
    const { data, width, height } = PNG.sync.read(await page.screenshot())
    palette ??= gif.quantize(data, 127)
    const pixels = gif.applyPalette(data, palette)
    const delta = pixels.slice()
    // Leave unchanged pixels transparent so the previous frame stays visible.
    if (previous) {
      for (let i = 0; i < pixels.length; i++) {
        if (pixels[i] === previous[i]) delta[i] = palette.length
      }
    }
    encoder.writeFrame(delta, width, height, {
      palette: previous ? undefined : [...palette, [0, 0, 0]],
      delay,
      dispose: 1,
      transparent: true,
      transparentIndex: palette.length,
    })
    previous = pixels
  }

  async function drag(name, dx, dy, steps) {
    const grip = await page.getByRole('separator', { name }).boundingBox()
    const x = grip.x + grip.width / 2
    const y = grip.y + grip.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await frame(320)
    for (let i = 1; i <= steps; i++) {
      const t = (1 - Math.cos(Math.PI * i / steps)) / 2
      await page.mouse.move(x + dx * t, y + dy * t)
      await frame(65)
    }
    await page.mouse.up()
    await frame(630)
  }

  await frame(700)
  await drag('Resize columns', -134, 0, 10)
  await drag('Resize right rows', 0, 206, 12)
  await page.getByRole('button', { name: 'Reset layout' }).click()
  await page.mouse.move(2, 2)
  await frame(650)
  encoder.finish()
  await writeFile('docs/resize.gif', encoder.bytes())
})
