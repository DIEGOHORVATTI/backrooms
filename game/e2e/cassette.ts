import { launch } from 'puppeteer-core'

const chrome = process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`
const url = process.argv[2] ?? 'https://cassette.gg/play/backrooms'
const shot = process.argv[3] ?? 'cassette.png'
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const theirs = /cloudflareinsights|cdn-cgi\/rum|csp-reports|^console: Failed to load resource/

const browser = await launch({
  executablePath: chrome,
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-site-isolation-trials',
  ],
})
const errors: string[] = []
const report = (text: string) => theirs.test(text) || errors.push(text)
let lobby = false
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720 })
  page.on('pageerror', (e) => report(`pageerror: ${String(e)}`))
  page.on('console', (m) => m.type() === 'error' && report(`console: ${m.text()}`))
  page.on('response', (r) => r.status() >= 400 && report(`http ${r.status()}: ${r.url()}`))
  page.on('requestfailed', (r) => report(`failed: ${r.url()} ${r.failure()?.errorText}`))
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await wait(8000)
  const game = page.frames().find((f) => f.url().includes('play.cassette.gg'))
  if (!game) throw new Error('game frame not found')
  await (await game.$('#title'))?.click()
  await wait(20000)
  lobby = await game.$eval('#title', (e) => !e.classList.contains('on'))
  await page.screenshot({ path: shot })
} finally {
  await browser.close()
}
console.log(lobby ? 'lobby on screen' : 'stuck on title')
console.log(errors.length ? errors.join('\n') : 'no game errors')
if (!lobby || errors.length) process.exit(1)
