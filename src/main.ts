import * as THREE from 'three'
import { playRadio, level, startAudio } from './audio/audio'
import { exposeTestHooks } from './debug/hooks'
import { think } from './entities/brain'
import { loadEntities, roster } from './entities/roster'
import { caught, closeInvite, enterLobby, reachedExit, shareInvite, useDoor } from './game/flow'
import { isPlaying, session } from './game/session'
import { type Body, loadBody } from './player/body'
import { toggleCamera, toggleNightShot, toggleZoom } from './player/camcorder'
import { updatePlayer } from './player/controller'
import { bindInput, lockPointer } from './player/input'
import { player } from './player/state'
import { adaptResolution, camera, post, renderFrame, scene } from './render/renderer'
import { byId } from './ui/dom'
import { updateHud } from './ui/hud'
import { clamp } from './util/math'
import { updateLights } from './world/lights'
import { cullProps, loadProps } from './world/props'
import type { Stage } from './world/stage'

const EXIT_REACH = 1
const DOOR_REACH = 0.75

let body: Body | null = null
const ready = Promise.all([loadBody(scene), loadProps(), loadEntities()]).then(([b]) => {
  body = b
  for (const e of roster) scene.add(e.obj)
})

bindInput(isPlaying, { toggleCamera, toggleNightShot, toggleZoom })
exposeTestHooks()

byId('title').addEventListener('click', async () => {
  if (session.status !== 'title') return
  startAudio()
  document.documentElement.requestFullscreen?.()?.catch?.(() => {})
  ;(screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })
    .lock?.('landscape')
    ?.catch(() => {})
  lockPointer()
  byId('tapHint').textContent = '...'
  await ready
  enterLobby()
})
byId('inviteShare').addEventListener('click', shareInvite)
byId('inviteBack').addEventListener('click', closeInvite)
byId('again').addEventListener('click', enterLobby)

const near = (x: number, z: number, r: number) => Math.hypot(x - player.x, z - player.z) < r

function checkTriggers(stage: Stage) {
  if (stage.exit && near(stage.exit.x, stage.exit.z, EXIT_REACH)) return reachedExit()
  const door = stage.doors.find((d) => d.ready() && near(d.x, d.z, DOOR_REACH))
  if (door) useDoor(door.action)
}

function hum(fixture: { x: number; z: number } | null) {
  if (!fixture) return
  const closeness = clamp(1 - Math.hypot(fixture.x - player.x, fixture.z - player.z) / 4, 0, 1)
  level('hum', 0.012 + 0.03 * closeness, 0.3)
}

function play(dt: number, t: number, stage: Stage, own: Body) {
  updatePlayer(dt, t, stage.collision, own)
  stage.tick(dt)
  checkTriggers(stage)
  if (session.hunter && isPlaying()) think(session.hunter, stage, roster, dt, caught)
  cullProps(stage.props, stage.collision, player.x, player.z, dt)
  hum(updateLights(stage.fixtures, player.x, player.z, player.nightShot, dt, t))
  if (session.portalShock > 0)
    post.uniforms.shock.value = Math.max(0, (session.portalShock -= dt) * 1.6)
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
    adaptResolution(dt)
  } else if (session.status === 'caught') trembling(dt)
  renderFrame()
}
loop()
