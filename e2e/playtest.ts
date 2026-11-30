import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { type Page, launch } from 'puppeteer-core'

const PORT = 8770
const out = process.argv[2] ?? '/tmp'
const root = new URL('..', import.meta.url).pathname
const chrome = process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`

type GameState = {
  mode: 'lobby' | 'level' | undefined
  lvl: number
  state: string
  camOn: boolean
  px: number
  pz: number
  monster: { x: number; z: number; state: string }
  exit: { x: number; z: number } | null
}

type Hooks = {
  getState: () => GameState
  teleport: (x: number, z: number) => void
  face: (x: number, z: number) => void
  monsterTo: (x: number, z: number) => void
  chase: () => void
  hideAll: () => void
  door: (a: 'solo' | 'invite') => void
  active: () => string | null
  ladder: () => (string | null)[]
  plan: () => { vW: boolean[][] }
  peekTest: () => number[] | null
}

declare global {
  interface Window {
    backrooms: Hooks
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function playtest(page: Page, errors: string[]) {
  const state = () => page.evaluate(() => window.backrooms.getState())
  const until = (fn: string, timeout = 60000) => page.waitForFunction(fn, { timeout })
  const shot = (name: string) => page.screenshot({ path: `${out}/${name}.png` })

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' })
  await page.click('#title')
  await until(
    `window.backrooms.getState().mode === 'lobby' && window.backrooms.getState().state === 'play'`,
    120000,
  )
  await wait(1500)
  await shot('lobby')

  await page.evaluate(() => window.backrooms.door('invite'))
  await wait(300)
  assert.match(
    await page.$eval('#inviteLink', (e) => e.textContent ?? ''),
    /\?room=[a-z0-9]{4,}/,
    'invite link',
  )
  await page.click('#inviteBack')
  await wait(300)

  await page.evaluate(() => window.backrooms.door('solo'))
  await until(
    `window.backrooms.getState().mode === 'level' && window.backrooms.getState().state === 'play'`,
  )
  await wait(1500)
  await shot('level0')
  assert.equal(
    await page.evaluate(() => window.backrooms.active()),
    'clark',
    'level 0 has the pirate Clark, as Ravi asked',
  )

  await page.keyboard.press('KeyC')
  await until('window.backrooms.getState().camOn', 30000)
  await page.keyboard.press('KeyC')
  await until('!window.backrooms.getState().camOn', 30000)

  await page.evaluate(() => {
    const G = window.backrooms
    G.teleport(1.6, 1.6)
    const blocked = G.plan().vW[0][1]
    if (blocked) G.monsterTo(1.6, 4.8)
    else G.monsterTo(4.8, 1.6)
    const m = G.getState().monster
    G.face(m.x, m.z)
    G.chase()
  })
  await wait(250)
  await page.evaluate(() => {
    const m = window.backrooms.getState().monster
    window.backrooms.teleport(m.x, m.z)
  })
  await until(`window.backrooms.getState().state === 'caught'`, 10000)
  await shot('caught')
  await until(`window.backrooms.getState().state === 'play'`, 10000)

  const ladder = await page.evaluate(() => window.backrooms.ladder())
  const kinds = ladder.filter(Boolean)
  assert.equal(new Set(kinds).size, kinds.length, 'every level has its own entity')
  for (let n = 1; n < ladder.length; n++) {
    const entity = ladder[n]
    const { exit } = await state()
    assert.ok(exit, 'level has an exit')
    await page.evaluate(
      (x, z) => {
        window.backrooms.hideAll()
        window.backrooms.teleport(x, z)
      },
      exit.x,
      exit.z,
    )
    await until(
      `window.backrooms.getState().lvl === ${n} && window.backrooms.getState().state === 'play'`,
    )
    assert.equal(await page.evaluate(() => window.backrooms.active()), entity, `level ${n} entity`)
    await wait(1500)
    await shot(`level${n}`)
  }
  const peek = await page.evaluate(() => {
    const G = window.backrooms
    for (let i = 0; i < 40; i++) {
      G.teleport(1.6 + 3.2 * (1 + ((i * 5) % 14)), 1.6 + 3.2 * (1 + ((i * 7) % 13)))
      const p = G.peekTest()
      if (p) {
        G.face(p[2], p[3])
        return p
      }
    }
    return null
  })
  assert.ok(peek, 'the entity finds a corner to peek from')
  await wait(1500)
  await shot('peek')

  const { exit } = await state()
  assert.ok(exit)
  await page.evaluate(
    (x, z) => {
      window.backrooms.hideAll()
      window.backrooms.teleport(x, z)
    },
    exit.x,
    exit.z,
  )
  await until(`window.backrooms.getState().state === 'end'`, 10000)
  assert.deepEqual(errors, [], 'no console errors')
}

async function modes(page: Page) {
  const until = (fn: string, timeout = 60000) => page.waitForFunction(fn, { timeout })
  const S = 'window.backrooms.getState()'
  const run = (code: string) => page.evaluate(code)
  await page.goto(`http://127.0.0.1:${PORT}/?hunt=fast`, { waitUntil: 'load' })
  await page.click('#title')
  await until(`${S}.mode === 'lobby' && ${S}.state === 'play'`, 120000)

  await run(`window.backrooms.door('infect')`)
  await until(`${S}.mode === 'infect' && ${S}.hunt.phase === 'seek'`)
  await run(
    `(() => { const G = window.backrooms, s = G.getState(); G.monsterTo(s.px + 1.2, s.pz) })()`,
  )
  await until(`${S}.hunt.seeker`, 30000)
  await until(`${S}.hunt.phase === 'over'`, 15000)
  await page.screenshot({ path: `${out}/infect.png` })

  await run(`window.backrooms.door('tapes')`)
  await until(`${S}.mode === 'tapes' && ${S}.hunt.phase === 'seek' && ${S}.tapes.floor.length > 0`)
  await run(`window.backrooms.hideAll()`)
  await run(
    `(() => { const G = window.backrooms, t = G.getState().tapes.floor[0]; G.teleport(t.x, t.z) })()`,
  )
  await until(`${S}.tapes.carrying === 1`, 10000)
  await run(
    `(() => { const G = window.backrooms, b = G.getState().tapes.base; G.teleport(b.x + 0.5, b.z + 0.5) })()`,
  )
  await until(`${S}.tapes.carrying === 0 && ${S}.tapes.score > 0`, 10000)
  await page.screenshot({ path: `${out}/tapes.png` })
}

const server = spawn(
  'python3',
  ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root],
  {
    stdio: 'ignore',
  },
)
await wait(600)
const browser = await launch({
  executablePath: chrome,
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const errors: string[] = []
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720 })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text())
  })
  await playtest(page, errors)
  await modes(page)
  assert.deepEqual(errors, [], 'no console errors in the modes')
  console.log(
    'playtest ok: lobby, invite, every level with its entity, catch, peek, end, contagion, tapes, no errors',
  )
} catch (e) {
  console.error('playtest FAILED:', e instanceof Error ? e.message : e, errors)
  process.exitCode = 1
} finally {
  await browser.close()
  server.kill()
}
