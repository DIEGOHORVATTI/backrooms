import * as THREE from 'three'
import { modeAct, modeCatch, modeEntity, modeTick, setupModes } from './modes'
import { updateAmbience } from './audio/ambience'
import { level, startAudio } from './audio/audio'
import { playRadio, spot, zap } from './audio/sfx'
import { exposeTestHooks } from './debug/hooks'
import { target } from './entities/target'
import {
  chooseTarget,
  coopTick,
  joinIfInvited,
  keepApart,
  runsEntities,
  setupCoop,
} from './net/coop'
import { roomFromUrl } from './net/link'
import { applyOrbit } from './debug/orbit'
import { think } from './entities/brain'
import { loadEntities, roster } from './entities/roster'
import { closeInvite, enterLobby, goBack, reachedExit, shareInvite, useDoor } from './game/flow'
import { isPlaying, session } from './game/session'
import { onCassette, platformReady, shown } from './platform/cassette'
import { type Body, loadBody } from './player/body'
import { toggleCamera, toggleNightShot } from './player/camcorder'
import { updatePlayer } from './player/controller'
import { bindInput, lockPointer } from './player/input'
import { player } from './player/state'
import { SUITS, dyeSuit, saveSuit, savedSuit } from './player/suit'
import { adaptResolution, camera, post, renderFrame, scene } from './render/renderer'
import { byId, toast } from './ui/dom'
import { updateHud } from './ui/hud'
import { clamp } from './util/math'
import { updateLights } from './world/lights'
import { loadProps } from './world/props/catalog'
import { cullProps } from './world/props/scatter'
import type { Stage } from './world/stage'

const EXIT_REACH = 0.9
const DOOR_REACH = 0.75
const ENTRY_REACH = 0.45
const WARDROBE_REACH = 0.9

let body: Body | null = null
let tapped = false
const hint = (text: string) => (byId('tapHint').textContent = text)
const fail = (e: unknown) =>
  hint(`Não deu para abrir o jogo neste aparelho. Recarregue a página. (${String(e).slice(0, 80)})`)
window.addEventListener('error', (e) => fail(e.message))
window.addEventListener('unhandledrejection', (e) => fail(e.reason))
THREE.DefaultLoadingManager.onProgress = (_, done, total) => {
  if (tapped && session.status === 'title') hint(`carregando ${Math.round((done / total) * 100)}%`)
}
const ready = Promise.all([
  loadBody(scene),
  loadProps(),
  loadEntities(),
  setupCoop(),
  platformReady,
]).then(([b]) => {
  body = b
  player.suit = savedSuit()
  dyeSuit(b, player.suit)
  for (const e of roster) scene.add(e.obj)
})

bindInput(isPlaying, { toggleCamera, toggleNightShot, act: modeAct })
setupModes()
if (roomFromUrl()) byId('tapHint').textContent = 'toque para entrar na sala do amigo'
exposeTestHooks()
if (location.protocol === 'https:' && !onCassette) navigator.serviceWorker?.register('sw.js')
shown()

byId('title').addEventListener('click', async () => {
  if (session.status !== 'title') return
  startAudio()
  void joinIfInvited()
  document.documentElement.requestFullscreen?.()?.catch?.(() => {})
  ;(screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })
    .lock?.('landscape')
    ?.catch(() => {})
  lockPointer()
  tapped = true
  hint('carregando...')
  await ready
  enterLobby()
})
byId('inviteShare').addEventListener('click', shareInvite)
byId('inviteBack').addEventListener('click', closeInvite)
byId('again').addEventListener('click', () => enterLobby())

const near = (x: number, z: number, r: number) => Math.hypot(x - player.x, z - player.z) < r

let closetArmed = true

function useWardrobe(stage: Stage) {
  if (!stage.wardrobe || !body) return
  const d = Math.hypot(stage.wardrobe.x - player.x, stage.wardrobe.z - player.z)
  if (d > WARDROBE_REACH * 1.6) closetArmed = true
  if (d > WARDROBE_REACH || !closetArmed) return
  closetArmed = false
  player.suit = (player.suit + 1) % SUITS.length
  dyeSuit(body, player.suit)
  saveSuit(player.suit)
  toast(`TRAJE ${SUITS[player.suit].name}`)
}

function checkTriggers(stage: Stage) {
  useWardrobe(stage)
  if (stage.exit && near(stage.exit.x, stage.exit.z, EXIT_REACH)) return reachedExit()
  if (stage.entry && near(stage.entry.x, stage.entry.z, ENTRY_REACH)) return goBack()
  const door = stage.doors.find((d) => near(d.x, d.z, DOOR_REACH))
  if (door) useDoor(door.action)
}

function presence() {
  const e = session.hunter
  if (!e || e.state === 'hidden' || !e.obj.visible) return null
  return { x: e.x, z: e.z, d: Math.hypot(e.x - player.x, e.z - player.z), seen: e.inner.visible }
}

function interference() {
  const p = presence()
  if (!p || !p.seen || p.d > 9) return 0
  const k = 1 - p.d / 9
  return k * k * (0.22 + 0.12 * Math.random())
}

function tension() {
  const e = session.hunter
  if (!e || e.state === 'hidden') return e ? 0.12 : 0.04
  if (e.state === 'chase') return 1
  const d = Math.hypot(e.x - player.x, e.z - player.z)
  return e.inner.visible ? clamp(1 - d / 20, 0.3, 0.7) : 0.25
}

function hum(fixture: { x: number; z: number } | null) {
  if (!fixture) return
  const closeness = clamp(1 - Math.hypot(fixture.x - player.x, fixture.z - player.z) / 4, 0, 1)
  level('hum', 0.012 + 0.03 * closeness, 0.3)
}

function play(dt: number, t: number, stage: Stage, own: Body) {
  updatePlayer(dt, t, stage.collision, own)
  keepApart(stage.collision)
  stage.tick(dt, player.x, player.z)
  checkTriggers(stage)
  chooseTarget(session.hunter)
  const e = session.hunter
  if (e && isPlaying() && runsEntities() && modeEntity(e, dt))
    think(e, stage, roster, dt, (m) => modeCatch(m, target.remote))
  coopTick(dt)
  modeTick(dt, own)
  cullProps(stage.props, stage.collision, player.x, player.z, dt)
  const lights = updateLights(
    stage.fixtures,
    player.x,
    player.z,
    player.nightShot,
    dt,
    t,
    presence(),
  )
  hum(lights.nearest)
  if (lights.sparked) zap(spot(lights.sparked.x, lights.sparked.z, 2.6))
  updateAmbience(player.x, player.z, tension(), dt)
  session.portalShock = Math.max(0, session.portalShock - dt)
  post.uniforms.shock.value = Math.max(session.portalShock * 1.6, interference())
  if (stage.radio) playRadio(stage.radio.x, stage.radio.z, dt)
  updateHud(dt)
}

function trembling(dt: number) {
  camera.rotation.set(
    player.pitch + (Math.random() - 0.5) * 0.05,
    player.yaw + (Math.random() - 0.5) * 0.05,
    0,
  )
  session.hunter?.anim.update(dt)
}

const clock = new THREE.Clock()

function loop() {
  requestAnimationFrame(loop)
  const dt = Math.min(clock.getDelta(), 0.05)
  const t = clock.elapsedTime
  post.uniforms.time.value = t
  post.uniforms.night.value = player.nightShot && player.cameraOn ? 1 : 0
  post.uniforms.exposure.value = player.nightShot ? 3.2 : 1
  const stage = session.stage
  if (!stage || !body) return
  if (session.status === 'play') {
    play(dt, t, stage, body)
    applyOrbit()
    adaptResolution(dt)
  } else if (session.status === 'caught') trembling(dt)
  renderFrame()
}
loop()
