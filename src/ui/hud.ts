import { STAMINA } from '../config'
import { IS_TOUCH } from '../device'
import { player } from '../player/state'
import { nightLamp, post } from '../render/renderer'
import { TOUCH_BUTTONS, byId } from './dom'

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
const today = new Date()
const DATE = `${String(today.getDate()).padStart(2, '0')} ${MONTHS[today.getMonth()]}. ${today.getFullYear()}`

const tape = { recorded: 0, battery: 100 }

export function resetTape() {
  tape.recorded = 0
  tape.battery = 100
}

const twoDigits = (v: number) => String(Math.floor(v)).padStart(2, '0')
const batteryBars = (b: number) => (b > 66 ? '▮▮▮' : b > 33 ? '▮▮▯' : '▮▯▯')

export function updateHud(dt: number) {
  tape.recorded += dt
  if (player.cameraOn)
    tape.battery = Math.max(1, tape.battery - dt * (player.nightShot ? 0.12 : 0.03))
  const s = Math.floor(tape.recorded)
  byId('tc').textContent = [s / 3600, (s / 60) % 60, s % 60].map(twoDigits).join(':')
  byId('bat').textContent = `${batteryBars(tape.battery)} ${Math.round(tape.battery)}%`
  byId('date').textContent = DATE
  const stamina = byId('stam')
  stamina.style.opacity = player.stamina < STAMINA - 0.05 ? '1' : '0'
  ;(stamina.firstElementChild as HTMLElement).style.width = `${(player.stamina / STAMINA) * 100}%`
}

export function syncCameraUi(playing: boolean) {
  if (!player.cameraOn) {
    player.nightShot = false
    player.zoom = 1
  }
  const viewing = player.cameraOn && playing
  document.body.classList.toggle('viewfinder', viewing)
  byId('cam').classList.toggle('on', viewing)
  byId('nvTag').style.display = player.nightShot ? 'block' : 'none'
  byId('bZoom').classList.toggle('on', IS_TOUCH && viewing)
  byId('bNv').classList.toggle('on', IS_TOUCH && viewing)
  byId('bNv').classList.toggle('active', player.nightShot)
  byId('bCam').classList.toggle('active', player.wantsCamera)
  nightLamp.visible = player.nightShot && player.cameraOn
  post.uniforms.vhs.value = player.cameraOn ? 1 : 0
}

export function showTouchControls(on: boolean) {
  for (const b of ['bRun', 'bCam', 'bCrouch']) byId(b).classList.toggle('on', on && IS_TOUCH)
  byId('bCrouch').classList.remove('active')
}

export function hideAllControls() {
  byId('cam').classList.remove('on')
  document.body.classList.remove('viewfinder')
  for (const b of TOUCH_BUTTONS) byId(b).classList.remove('on')
}

export function blink() {
  const b = byId('blink')
  b.style.transition = 'none'
  b.style.opacity = '1'
  requestAnimationFrame(() => {
    b.style.transition = 'opacity .25s'
    b.style.opacity = '0'
  })
}
