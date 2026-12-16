import { chromium } from 'playwright'
import { createServer } from 'vite'

export async function withDemo(run) {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const { port } = server.httpServer.address()
    await run(browser, `http://127.0.0.1:${port}/`)
  } finally {
    await browser?.close()
    await server.close()
  }
}
