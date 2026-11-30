import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { type Browser, type Page, launch } from 'puppeteer-core'

const PORT = 8771
const ROOMS_PORT = 8788
const ROOMS = `server=ws://127.0.0.1:${ROOMS_PORT}&hunt=fast`
const root = new URL('..', import.meta.url).pathname
const chrome = process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`
const args = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--autoplay-policy=no-user-gesture-required',
]
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

type State = {
  mode: string
  lvl: number
  state: string
  exit: { x: number; z: number }
  px: number
  pz: number
}
type Ent = { name: string; state: string; visible: boolean }

const run = (p: Page, code: string) => p.evaluate(code)
const state = (p: Page) =>
  p.evaluate('window.backrooms.getState()') as Promise<State & { ents: Ent[] }>
const until = (p: Page, code: string, timeout = 60000) => p.waitForFunction(code, { timeout })

const inLevel = (lvl: number) =>
  `window.backrooms.getState().mode === 'level' && window.backrooms.getState().lvl === ${lvl} && window.backrooms.getState().state === 'play'`
const toExit = `(() => { const G = window.backrooms; G.hideAll(); const e = G.getState().exit; G.teleport(e.x, e.z) })()`

type Hunt = {
  phase: string
  seekers: string[]
  seeker: boolean
  disguise: string | null
  id: string
}
const huntOf = (p: Page) => p.evaluate('window.backrooms.getState().hunt') as Promise<Hunt>
const phaseIs = (phase: string) => `window.backrooms.getState().hunt.phase === '${phase}'`

async function hideAndSeek(host: Page, guest: Page) {
  for (const p of [host, guest]) await run(p, `window.backrooms.door('hunt')`)
  for (const p of [host, guest])
    await until(p, `window.backrooms.getState().mode === 'hunt' && ${phaseIs('hide')}`)
  const roles = await Promise.all([huntOf(host), huntOf(guest)])
  assert.equal(roles.filter((r) => r.seeker).length, 1, 'one of two players seeks')
  assert.deepEqual(roles[0].seekers, roles[1].seekers, 'both agree on who seeks')
  const [seeker, hider] = roles[0].seeker ? [host, guest] : [guest, host]
  await run(hider, `window.backrooms.disguise('chair')`)
  await until(seeker, phaseIs('seek'))
  const hiderId = (await huntOf(hider)).id
  await run(seeker, `window.backrooms.tag('${hiderId}')`)
  await until(hider, `window.backrooms.getState().hunt.seeker`)
  for (const p of [host, guest]) await until(p, phaseIs('over'))
  for (const p of [host, guest]) await until(p, phaseIs('hide'))
}

async function coop(host: Page, guest: Page) {
  await host.goto(`http://127.0.0.1:${PORT}/?${ROOMS}`)
  await host.click('#title')
  await until(host, `window.backrooms.getState().state === 'play'`, 120000)
  await run(host, `window.backrooms.door('invite')`)
  await until(host, `window.backrooms.coop().status === 'waiting'`, 20000)
  const link = (await host.$eval('#inviteLink', (e) => e.textContent)) ?? ''
  assert.match(link, /\?room=[a-z0-9]{4,}/, 'invite link has a room')

  await guest.goto(`${link}&${ROOMS}`)
  await guest.click('#title')
  await until(guest, `window.backrooms.coop().status === 'connected'`)
  await until(host, `window.backrooms.coop().status === 'connected'`, 30000)

  await run(guest, `window.backrooms.door('solo')`)
  await until(guest, inLevel(0))
  await wait(1500)
  assert.equal((await state(host)).mode, 'lobby', 'each player walks through doors alone')
  await run(host, `window.backrooms.door('solo')`)
  await until(host, inLevel(0))
  assert.deepEqual(
    (await state(host)).exit,
    (await state(guest)).exit,
    'both players get the same map',
  )

  let seen: Ent | undefined
  for (let tries = 0; tries < 6 && !seen; tries++) {
    for (const p of [host, guest])
      await run(
        p,
        `(() => { const G = window.backrooms, s = G.getState(); G.monsterTo(s.px + 7, s.pz + 0.2) })()`,
      )
    await wait(500)
    const both = await Promise.all([state(host), state(guest)])
    seen = both.every((s) => s.ents.some((e) => e.visible && e.state !== 'hidden'))
      ? both[1].ents.find((e) => e.visible)
      : undefined
  }
  assert.ok(seen, 'both players see the same entity')

  await run(guest, toExit)
  await until(guest, inLevel(1))
  await wait(1500)
  assert.equal((await state(host)).lvl, 0, 'the host stays until it finds the exit')
  await run(host, toExit)
  await until(host, inLevel(1))
  const rooms = await Promise.all(
    [host, guest].map((p) => p.evaluate('window.backrooms.coop().room')),
  )
  const seeds = await Promise.all(
    [host, guest].map((p) => p.evaluate('window.backrooms.getState().seed')),
  )
  assert.deepEqual(
    (await state(host)).exit,
    (await state(guest)).exit,
    `next level is shared too ${rooms} ${seeds}`,
  )

  await run(guest, `(() => { const G = window.backrooms; G.hideAll(); G.teleport(1.6, 0.4) })()`)
  await until(guest, inLevel(0))
  const back = await state(guest)
  assert.ok(
    Math.hypot(back.px - back.exit.x, back.pz - back.exit.z) < 2,
    'going back puts you next to the exit you came through',
  )
}

const server = spawn(
  'python3',
  ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root],
  {
    stdio: 'ignore',
  },
)
const rooms = spawn(
  'wrangler',
  ['dev', '--local', '--port', String(ROOMS_PORT), '--ip', '127.0.0.1'],
  { cwd: `${root}server`, stdio: 'ignore' },
)
for (let i = 0; i < 60; i++) {
  const up = await fetch(`http://127.0.0.1:${ROOMS_PORT}/rooms`).then(
    (r) => r.ok,
    () => false,
  )
  if (up) break
  await wait(500)
}
const browsers: Browser[] = await Promise.all(
  [1, 2].map(() => launch({ executablePath: chrome, headless: true, args })),
)
const errors: string[] = []
try {
  const [host, guest] = await Promise.all(browsers.map((b) => b.newPage()))
  for (const p of [host, guest]) {
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.setViewport({ width: 480, height: 300 })
  }
  await coop(host, guest)
  await hideAndSeek(host, guest)
  assert.deepEqual(errors, [], 'no page errors')
  console.log(
    'coop ok: invite link, join, shared map, shared entity, everyone travels alone, way back, hide and seek round',
  )
} catch (e) {
  console.error('coop FAILED:', e instanceof Error ? e.stack : e, errors)
  process.exitCode = 1
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  server.kill()
  rooms.kill()
}
