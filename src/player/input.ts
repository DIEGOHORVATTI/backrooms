import { IS_TOUCH } from '../device'
import { renderer } from '../render/renderer'
import { byId } from '../ui/dom'
import { clamp } from '../util/math'
import { player } from './state'

const MOUSE_SENSITIVITY = 0.0021
const TOUCH_SENSITIVITY = 0.0055
const PITCH_LIMIT = 1.25
const POINTER_LOCK_GLITCH = 250
const JOYSTICK_RADIUS = 50

const keys = new Set<string>()
const stick = { id: null as number | null, sx: 0, sy: 0, dx: 0, dy: 0 }
const lookTouch = { id: null as number | null, x: 0, y: 0 }
let runButton = false
export const forcedMove = { forward: 0, strafe: 0 }

export type Actions = {
  toggleCamera: () => void
  toggleNightShot: () => void
  toggleZoom: () => void
}

export const lockPointer = () => {
  if (!IS_TOUCH && document.pointerLockElement !== renderer.domElement)
    renderer.domElement.requestPointerLock?.()?.catch?.(() => {})
}

function turn(dx: number, dy: number) {
  player.yaw -= dx
  player.yawVelocity -= dx
  player.pitch = clamp(player.pitch - dy, -PITCH_LIMIT, PITCH_LIMIT)
}

function onTouchStart(t: Touch) {
  if (t.clientX < innerWidth * 0.45 && stick.id === null) {
    Object.assign(stick, { id: t.identifier, sx: t.clientX, sy: t.clientY, dx: 0, dy: 0 })
    Object.assign(byId('joy').style, {
      display: 'block',
      left: `${t.clientX}px`,
      top: `${t.clientY}px`,
    })
  } else if (lookTouch.id === null)
    Object.assign(lookTouch, { id: t.identifier, x: t.clientX, y: t.clientY })
}

function onTouchMove(t: Touch) {
  if (t.identifier === stick.id) {
    stick.dx = clamp((t.clientX - stick.sx) / JOYSTICK_RADIUS, -1, 1)
    stick.dy = clamp((t.clientY - stick.sy) / JOYSTICK_RADIUS, -1, 1)
    byId('knob').style.transform = `translate(${stick.dx * 35}px, ${stick.dy * 35}px)`
  } else if (t.identifier === lookTouch.id) {
    turn(
      (t.clientX - lookTouch.x) * TOUCH_SENSITIVITY,
      (t.clientY - lookTouch.y) * TOUCH_SENSITIVITY,
    )
    lookTouch.x = t.clientX
    lookTouch.y = t.clientY
  }
}

function onTouchEnd(t: Touch) {
  if (t.identifier === stick.id) {
    Object.assign(stick, { id: null, dx: 0, dy: 0 })
    byId('joy').style.display = 'none'
    byId('knob').style.transform = ''
  }
  if (t.identifier === lookTouch.id) lookTouch.id = null
}

function bindButton(id: string, action: () => void) {
  byId(id).addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault()
      action()
    },
    { passive: false },
  )
}

export function bindInput(isPlaying: () => boolean, actions: Actions) {
  window.addEventListener('keydown', (e) => {
    keys.add(e.code)
    if (!isPlaying() || e.repeat) return
    if (e.code === 'KeyF') actions.toggleNightShot()
    if (e.code === 'KeyC') actions.toggleCamera()
    if (e.code === 'KeyZ') actions.toggleZoom()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('wheel', (e) => {
    if (isPlaying() && player.cameraOn && e.deltaY < 0 === (player.zoom === 1)) actions.toggleZoom()
  })
  renderer.domElement.addEventListener('click', () => isPlaying() && lockPointer())
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== renderer.domElement || !isPlaying()) return
    if (Math.abs(e.movementX) > POINTER_LOCK_GLITCH || Math.abs(e.movementY) > POINTER_LOCK_GLITCH)
      return
    turn(e.movementX * MOUSE_SENSITIVITY, e.movementY * MOUSE_SENSITIVITY)
  })
  const onTouch = (e: TouchEvent) => {
    if (!isPlaying() || (e.target as HTMLElement).classList?.contains('tbtn')) return
    e.preventDefault()
    const handle =
      e.type === 'touchstart' ? onTouchStart : e.type === 'touchmove' ? onTouchMove : onTouchEnd
    for (const t of e.changedTouches) handle(t)
  }
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
    window.addEventListener(ev, onTouch, { passive: false })
  bindButton('bRun', () => {
    runButton = true
    byId('bRun').classList.add('active')
  })
  for (const ev of ['touchend', 'touchcancel'] as const)
    byId('bRun').addEventListener(ev, () => {
      runButton = false
      byId('bRun').classList.remove('active')
    })
  bindButton('bNv', actions.toggleNightShot)
  bindButton('bCam', actions.toggleCamera)
  bindButton('bZoom', actions.toggleZoom)
  bindButton('bCrouch', () => {
    player.crouchToggle = !player.crouchToggle
    byId('bCrouch').classList.toggle('active', player.crouchToggle)
  })
}

export function readMove() {
  let forward = -stick.dy + forcedMove.forward
  let strafe = stick.dx + forcedMove.strafe
  if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1
  if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1
  if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1
  if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1
  const mag = Math.hypot(forward, strafe)
  if (mag > 1) {
    forward /= mag
    strafe /= mag
  }
  return {
    forward,
    strafe,
    moving: mag > 0.2,
    run: keys.has('ShiftLeft') || keys.has('ShiftRight') || runButton,
    crouch: player.crouchToggle || keys.has('KeyX'),
  }
}
