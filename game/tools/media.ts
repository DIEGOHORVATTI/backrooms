import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { type Page, launch } from 'puppeteer-core'

const PORT = 8790
const root = new URL('..', import.meta.url).pathname
const out = `${root}media`
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
  cwd: root,
  stdio: 'ignore',
})
await wait(600)
const browser = await launch({
  executablePath: process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

type Hooks = {
  getState(): { px: number; pz: number }
  stage(): { collision: { sees(ax: number, az: number, bx: number, bz: number): boolean } }
  face(x: number, z: number): void
  showcase(x: number, z: number): void
}

const hooks = (page: Page, code: string) => page.evaluate(`window.backrooms.${code}`)

async function open(width: number, height: number) {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.setViewport({ width, height, deviceScaleFactor: 1.5 })
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' })
  await page.click('#title')
  await page.waitForFunction('window.backrooms?.getState().state === "play"', { timeout: 120000 })
  await page.addStyleTag({ content: '#joy,.tbtn,#toast{display:none!important}' })
  return page
}

async function level(page: Page, n: number) {
  await hooks(page, `jump(${n})`)
  await wait(2500)
  await page.waitForFunction('window.backrooms.getState().state === "play"', { timeout: 120000 })
}

async function showcase(page: Page, distance: number) {
  await hooks(page, 'hideAll()')
  const placed = await page.evaluate((want: number) => {
    const b = (window as unknown as { backrooms: Hooks }).backrooms
    const s = b.getState()
    const c = b.stage().collision
    const at = (a: number, d: number): [number, number] => [
      s.px - Math.sin(a) * d,
      s.pz - Math.cos(a) * d,
    ]
    let best = { a: 0, d: 0 }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 16) {
      let d = 0
      while (d < 20 && c.sees(s.px, s.pz, ...at(a, d + 0.5))) d += 0.5
      if (d > best.d) best = { a, d }
    }
    const far = at(best.a, best.d)
    b.face(far[0], far[1])
    if (want > 0) b.showcase(...at(best.a, Math.min(want, best.d - 1)))
    return best
  }, distance)
  console.log('view', JSON.stringify(placed))
  await wait(1500)
}

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 })

try {
  const wide = await open(1280, 720)
  await wait(2000)
  await shot(wide, 'shot-lobby')
  await level(wide, 0)
  await showcase(wide, 4)
  await shot(wide, 'shot-level0')
  await level(wide, 4)
  await showcase(wide, 4.5)
  await shot(wide, 'shot-fun')
  await level(wide, 5)
  await showcase(wide, 0)
  await shot(wide, 'shot-pool')

  const tall = await open(600, 900)
  await level(tall, 0)
  await showcase(tall, 0)
  await tall.addStyleTag({
    content: `#cam{display:none!important}
#box{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;
justify-content:flex-start;padding-top:12vh;pointer-events:none;
background:linear-gradient(rgba(0,0,0,.75),rgba(0,0,0,0) 45%,rgba(0,0,0,0) 70%,rgba(0,0,0,.8))}
#box h1{font:700 64px/1 'Courier New',Courier,monospace;letter-spacing:.18em;margin:0 -.18em 0 0;
color:#ede6cc;text-shadow:-3px 0 rgba(232,52,42,.7),3px 0 rgba(80,200,255,.6),0 0 24px rgba(237,230,204,.35)}
#box p{font:700 20px/1 'Courier New',monospace;letter-spacing:.3em;color:#ede6cc;opacity:.8;margin-top:18px}
#box .rec{position:fixed;bottom:6vh;font:700 22px 'Courier New',monospace;color:#ede6cc;letter-spacing:.2em}
#box .rec i{color:#e8342a;font-style:normal}`,
  })
  await tall.evaluate(() => {
    const box = document.createElement('div')
    box.id = 'box'
    box.innerHTML = '<h1>BACKROOMS</h1><p>FIND THE WAY OUT</p><div class="rec"><i>●</i> REC</div>'
    document.body.append(box)
  })
  await wait(500)
  await shot(tall, 'box')
} finally {
  await browser.close()
  server.kill()
}
console.log('media ok')
