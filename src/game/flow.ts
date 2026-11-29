import { level, noClipSound, thump, tone } from '../audio/audio'
import { hide } from '../entities/brain'
import { activate, roster } from '../entities/roster'
import type { Entity } from '../entities/types'
import { lockPointer } from '../player/input'
import { placePlayer, player } from '../player/state'
import { camera, post } from '../render/renderer'
import { EYE_HEIGHT } from '../config'
import { byId, showScreen } from '../ui/dom'
import { hideAllControls, resetTape, showTouchControls, syncCameraUi } from '../ui/hud'
import { buildLobby } from '../world/lobby'
import { type DoorAction, type Stage, buildLevel } from '../world/stage'
import { LEVELS, isLastLevel } from './levels'
import { session } from './session'

const LEVEL_CARD_MS = 1400
const DOOR_DELAY_MS = 350
const CAUGHT_MS = 1000
const REWIND_MS = 2200

function start(stage: Stage) {
  session.stage = stage
  placePlayer(stage.start.x, stage.start.z, stage.start.yaw)
  session.hunter = stage.kind === 'level' ? activate(LEVELS[session.level].entity) : activate(null)
  begin()
}

function begin() {
  showScreen(null)
  session.status = 'play'
  resetTape()
  showTouchControls(true)
  syncCameraUi(true)
  lockPointer()
  level('hum', 0.035)
  level('room', 0.25)
  level('radioOut', session.stage?.radio ? 1 : 0)
}

export function enterLobby() {
  session.doorBusy = false
  session.level = 0
  start(buildLobby())
}

export function goLevel(n: number) {
  session.level = n
  session.status = 'loading'
  post.uniforms.shock.value = 1
  noClipSound()
  byId('lvlName').querySelector('h2')?.replaceChildren(LEVELS[n].name)
  showScreen('lvlName')
  setTimeout(() => {
    start(buildLevel(LEVELS[n].theme))
    session.portalShock = 0.6
  }, LEVEL_CARD_MS)
}

const shareLabel = (text: string) =>
  byId('inviteShare').querySelector('.text')?.replaceChildren(text)

function inviteLink() {
  const room = Math.random().toString(36).slice(2, 8)
  return `${location.origin}${location.pathname}?room=${room}`
}

export function useDoor(action: DoorAction) {
  if (session.doorBusy) return
  session.doorBusy = true
  if (action === 'solo') {
    post.uniforms.shock.value = 1
    noClipSound()
    setTimeout(() => {
      goLevel(0)
      session.doorBusy = false
    }, DOOR_DELAY_MS)
    return
  }
  byId('inviteLink').textContent = inviteLink()
  session.status = 'invite'
  document.exitPointerLock?.()
  showScreen('invite')
}

export function closeInvite() {
  showScreen(null)
  session.status = 'play'
  session.doorBusy = false
  player.z = 1.8
  shareLabel('COMPARTILHAR LINK')
  lockPointer()
}

export async function shareInvite() {
  const url = byId('inviteLink').textContent ?? ''
  try {
    if (navigator.share)
      await navigator.share({ title: 'Backrooms', text: 'Entra no Backrooms comigo!', url })
    else {
      await navigator.clipboard.writeText(url)
      shareLabel('COPIADO!')
    }
  } catch {
    shareLabel('COMPARTILHAR LINK')
  }
}

function faceTheHunter(e: Entity) {
  const d = Math.hypot(player.x - e.x, player.z - e.z) || 1
  player.x = e.x + ((player.x - e.x) / d) * 1.4
  player.z = e.z + ((player.z - e.z) / d) * 1.4
  camera.position.set(player.x, EYE_HEIGHT, player.z)
  player.yaw = Math.atan2(-(e.x - player.x), -(e.z - player.z))
  player.pitch = 0.18
  e.obj.rotation.y = Math.atan2(player.x - e.x, player.z - e.z)
  e.anim.play('attack')
}

export function caught(e: Entity) {
  session.status = 'caught'
  faceTheHunter(e)
  tone(90, 40, 1.2, 0.6)
  thump(8000, 0.9, 1.0)
  level('hum', 0, 0.05)
  level('radioOut', 0, 0.05)
  let shock = 0
  const shake = setInterval(() => {
    post.uniforms.shock.value = Math.min(1, (shock += 0.12))
  }, 60)
  setTimeout(() => {
    clearInterval(shake)
    post.uniforms.shock.value = 0
    showScreen('lost')
    byId('cam').classList.remove('on')
    setTimeout(() => session.stage && start(session.stage), REWIND_MS)
  }, CAUGHT_MS)
}

export function reachedExit() {
  if (!isLastLevel(session.level)) return goLevel(session.level + 1)
  session.status = 'end'
  for (const e of roster) hide(e, Infinity)
  level('hum', 0, 0.3)
  level('radioOut', 0, 0.3)
  level('room', 0, 0.5)
  document.exitPointerLock?.()
  hideAllControls()
  showScreen('end')
}
