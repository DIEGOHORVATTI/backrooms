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
let jumpPressed = false
export const forcedMove = { forward: 0, strafe: 0 }

export type Actions = {
  toggleCamera: () => void
  toggleNightShot: () => void
  act: () => void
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
    if (e.code === 'Space' && isPlaying()) {
      e.preventDefault()
      if (!e.repeat) jumpPressed = true
    }
    if (!isPlaying() || e.repeat) return
    if (e.code === 'KeyF') actions.toggleNightShot()
    if (e.code === 'KeyC') actions.toggleCamera()
    if (e.code === 'KeyE') actions.act()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  renderer.domElement.addEventListener('click', () => isPlaying() && lockPointer())
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== renderer.domElement || !isPlaying()) return
    if (Math.abs(e.movementX) > POINTER_LOCK_GLITCH || Math.abs(e.movementY) > POINTER_LOCK_GLITCH)
      return
    turn(e.movementX * MOUSE_SENSITIVITY, e.movementY * MOUSE_SENSITIVITY)
  })
  const onTouch = (e: TouchEvent) => {
    const ends = e.type === 'touchend' || e.type === 'touchcancel'
    if (ends) for (const t of e.changedTouches) onTouchEnd(t)
    if (ends || !isPlaying() || (e.target as HTMLElement).classList?.contains('tbtn')) return
    e.preventDefault()
    const handle = e.type === 'touchstart' ? onTouchStart : onTouchMove
    for (const t of e.changedTouches) handle(t)
  }
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
    window.addEventListener(ev, onTouch, { passive: false })
  const run = byId('bRun')
  const hold = (on: boolean) => (e: Event) => {
    e.preventDefault()
    runButton = on
    run.classList.toggle('active', on)
  }
  run.addEventListener('touchstart', hold(true), { passive: false })
  for (const ev of ['touchend', 'touchcancel'] as const)
    run.addEventListener(ev, hold(false), { passive: false })
  window.addEventListener('blur', releaseAll)
  document.addEventListener('visibilitychange', releaseAll)
  bindButton('bNv', actions.toggleNightShot)
  bindButton('bCam', actions.toggleCamera)
  bindButton('bAct', actions.act)
  bindButton('bJump', () => (jumpPressed = true))
}

export function stopRunning() {
  runButton = false
  byId('bRun').classList.remove('active')
}

export function releaseAll() {
  keys.clear()
  for (const id of [stick.id, lookTouch.id])
    if (id !== null) onTouchEnd({ identifier: id } as Touch)
  stopRunning()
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
  const jump = jumpPressed
  jumpPressed = false
  return {
    forward,
    strafe,
    moving: mag > 0.2,
    run: keys.has('ShiftLeft') || keys.has('ShiftRight') || runButton,
    jump,
  }
}
