import { resumeAmbience, silence } from '../audio/ambience'
import { level, thump, tone } from '../audio/audio'
import { doorOpens, noClip, spot } from '../audio/sfx'
import { hide } from '../entities/brain'
import { activate, roster } from '../entities/roster'
import type { Entity } from '../entities/types'
import { lockPointer } from '../player/input'
import { placePlayer, player } from '../player/state'
import { camera, post, renderer, scene } from '../render/renderer'
import { EYE_HEIGHT } from '../config'
import { byId, showScreen } from '../ui/dom'
import { hideAllControls, resetTape, showTouchControls, syncCameraUi } from '../ui/hud'
import { buildLobby } from '../world/lobby'
import { BASE_CELLS } from '../modes/slots'
import type { PropSet } from '../world/props/sets'
import type { ThemeName } from '../world/themes'
import { type DoorAction, type ModeKind, type Stage, buildLevel } from '../world/stage'
import type { EntityKind } from './levels'
import { LEVELS, isLastLevel } from './levels'
import { session } from './session'
import { net, shareRoom } from '../net/link'
import { onCassette, ownsFullGame } from '../platform/cassette'

const runSeed = (Math.random() * 1e9) | 0

export const flowHooks = {
  seed: (n: number) => runSeed + n * 7919,
  invite: () => `${location.origin}${location.pathname}`,
}

const LEVEL_CARD_MS = 1400
const CAUGHT_MS = 1000
const REWIND_MS = 2200

function start(stage: Stage, back = false) {
  session.stage = stage
  const at = back ? stage.arrival : stage.start
  placePlayer(at.x, at.z, at.yaw)
  const kind = stage.kind
  session.hunter = activate(
    kind === 'level' ? LEVELS[session.level].entity : kind === 'lobby' ? null : MAPS[kind].entity,
  )
  warmShaders()
  begin()
}

function warmShaders() {
  const parts = roster.flatMap((e) => [e.obj, e.inner])
  const shown = parts.map((o) => o.visible)
  for (const o of parts) o.visible = true
  renderer.compile(scene, camera)
  parts.forEach((o, i) => (o.visible = shown[i]))
}

function begin() {
  showScreen(null)
  session.status = 'play'
  resetTape()
  showTouchControls(true)
  syncCameraUi(true)
  lockPointer()
  resumeAmbience()
  level('radioOut', session.stage?.radio ? 1 : 0)
}

export function enterLobby(back = false) {
  session.doorBusy = false
  session.level = 0
  start(buildLobby(), back)
}

function travel(title: string, build: () => Stage, back = false) {
  session.status = 'loading'
  post.uniforms.shock.value = 1
  noClip()
  byId('lvlName').querySelector('h2')?.replaceChildren(title)
  showScreen('lvlName')
  setTimeout(() => {
    start(build(), back)
    session.portalShock = 0.6
  }, LEVEL_CARD_MS)
}

export function goLevel(n: number, back = false) {
  const seed = flowHooks.seed(n)
  session.seed = seed
  session.level = n
  travel(LEVELS[n].name, () => buildLevel(LEVELS[n].theme, seed, n === 0 ? 'chalk' : 'door'), back)
}

type ModeMap = {
  title: string
  theme: ThemeName
  props?: PropSet
  entity: EntityKind | null
  seed: number
  clear?: [number, number][]
}

const MAPS: Record<ModeKind, ModeMap> = {
  hunt: { title: 'ESCONDE-ESCONDE', theme: 'yellow', props: 'hunt', entity: null, seed: 1000 },
  infect: { title: 'CONTÁGIO', theme: 'concrete', entity: 'moth', seed: 1001 },
  tapes: { title: 'FITAS', theme: 'yellow', entity: 'clark', seed: 1002, clear: BASE_CELLS },
}

export function goMode(mode: ModeKind) {
  session.level = 0
  const m = MAPS[mode]
  const seed = flowHooks.seed(m.seed)
  travel(m.title, () =>
    buildLevel(m.theme, seed, 'chalk', { size: 9, props: m.props, mode, clear: m.clear }),
  )
}

const shareLabel = (text: string) =>
  byId('inviteShare').querySelector('.text')?.replaceChildren(text)

async function unlockedMode() {
  session.status = 'loading'
  document.exitPointerLock?.()
  if (await ownsFullGame()) return true
  enterLobby(true)
  return false
}

export async function useDoor(action: DoorAction) {
  if (session.doorBusy) return
  session.doorBusy = true
  if (action !== 'invite') {
    if (action === 'solo') goLevel(0)
    else if (await unlockedMode()) goMode(action)
    session.doorBusy = false
    return
  }
  byId('inviteLink').textContent = flowHooks.invite()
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

async function shareCassetteRoom() {
  if (await shareRoom()) return
  await navigator.clipboard.writeText(net.room)
  shareLabel('CÓDIGO COPIADO!')
}

export async function shareInvite() {
  if (onCassette) return shareCassetteRoom().catch(() => shareLabel('COMPARTILHAR LINK'))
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

export function goBack() {
  doorOpens(spot(player.x, player.z))
  if (session.level === 0) return enterLobby(true)
  goLevel(session.level - 1, true)
}

export async function reachedExit() {
  doorOpens(spot(player.x, player.z))
  if (isLastLevel(session.level)) return finish()
  if (session.level === 0 && !(await unlockedMode())) return
  goLevel(session.level + 1)
}

export function finish() {
  session.status = 'end'
  for (const e of roster) hide(e, Infinity)
  silence()
  document.exitPointerLock?.()
  hideAllControls()
  showScreen('end')
}
