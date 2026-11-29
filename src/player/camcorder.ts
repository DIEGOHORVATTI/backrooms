import { thump, tone } from '../audio/audio'
import { blink, syncCameraUi } from '../ui/hud'
import { clamp } from '../util/math'
import { player } from './state'

const ZOOM = 2.4
const RAISE_RATE = 0.95
const LOWER_RATE = 1.4
const POCKET_MARK = 0.3
const VIEWFINDER_MARK = 0.97

export function toggleZoom() {
  if (!player.cameraOn) return
  player.zoom = player.zoom === 1 ? ZOOM : 1
  const zoomingIn = player.zoom > 1
  tone(zoomingIn ? 900 : 1300, zoomingIn ? 1300 : 900, 0.45, 0.05, 'square')
}

export function toggleNightShot() {
  if (!player.cameraOn) return
  player.nightShot = !player.nightShot
  syncCameraUi(true)
  thump(3000, 0.15, 0.05)
}

export function toggleCamera() {
  player.wantsCamera = !player.wantsCamera
}

export function updateCamcorder(dt: number) {
  const before = player.cameraRaise
  player.cameraRaise = clamp(
    before + (player.wantsCamera ? dt * RAISE_RATE : -dt * LOWER_RATE),
    0,
    1,
  )
  if ((before - POCKET_MARK) * (player.cameraRaise - POCKET_MARK) < 0) thump(1600, 0.18, 0.25)
  const on = player.cameraRaise > VIEWFINDER_MARK
  if (on === player.cameraOn) return
  player.cameraOn = on
  blink()
  thump(2500, 0.2, 0.06)
  syncCameraUi(true)
  if (on) tone(2600, 2600, 0.12, 0.05, 'square')
}
