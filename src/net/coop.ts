import { floorSurface } from '../audio/ambience'
import { emitter, placeAt } from '../audio/audio'
import { footstep, spot } from '../audio/sfx'
import { VOICES } from '../audio/voices'
import { hide } from '../entities/brain'
import { roster } from '../entities/roster'
import { aimAt } from '../entities/target'
import type { Entity } from '../entities/types'
import {
  caught,
  closeInvite,
  enterLobby,
  finish,
  flowHooks,
  goLevel,
  reachedExit,
} from '../game/flow'
import { session } from '../game/session'
import { dyeSuit } from '../player/suit'
import { type Body, gaitAmount, loadBody, poseBody, strideRate } from '../player/body'
import { player } from '../player/state'
import { scene } from '../render/renderer'
import { byId, toast } from '../ui/dom'
import { clamp, damp, wrapAngle } from '../util/math'
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED } from '../config'
import type { Collision } from '../world/collision'
import { connected, host, join, net, newRoom, on, onStatus, roomFromUrl, send } from './peer'
import type { HunterSnapshot, Pose } from './protocol'

const SEND_EVERY = 1 / 15

let ghost: Body | null = null
let remote: Pose | null = null
let mirror: HunterSnapshot | null = null
const shown = { x: 0, z: 0, yaw: 0, stride: 0, speed: 0, suit: 0 }
let sendIn = 0
const ghostSteps = { last: 0, sound: null as PannerNode | null }

const isHost = () => net.role === 'host' && connected()
const isGuest = () => net.role === 'guest' && connected()
export const runsEntities = () => net.role !== 'guest' || !connected()

const STATUS_TEXT = {
  off: '',
  waiting: 'Esperando o amigo abrir o link...',
  connecting: 'Entrando na sala do amigo...',
  connected: 'AMIGO CONECTADO!',
  lost: 'O amigo saiu da sala.',
  failed: 'Não deu para conectar. Confira o link e a internet.',
}

function localPose(): Pose {
  const speed = Math.hypot(player.vx, player.vz)
  const sin = Math.sin(player.yaw)
  const cos = Math.cos(player.yaw)
  const moving = speed > 0.05
  return {
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    stride: player.stride,
    speed,
    run: clamp((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED), 0, 1),
    sideways: moving ? -(player.vx * cos + player.vz * -sin) / speed : 0,
    forward: moving ? (player.vx * -sin + player.vz * -cos) / speed : 1,
    raise: player.cameraRaise,
    crouch: player.crouch,
    suit: player.suit,
  }
}

const sameRoom = () =>
  !!remote && remote.mode === session.stage?.kind && remote.lvl === session.level

function syncCurrentPlace() {
  if (session.stage?.kind === 'level') send({ t: 'level', n: session.level, seed: session.seed })
  else send({ t: 'lobby' })
}

function snapshot(e: Entity | null): HunterSnapshot | null {
  if (!e) return null
  return {
    kind: e.kind,
    x: e.x,
    z: e.z,
    yaw: e.obj.rotation.y,
    lean: e.obj.rotation.z,
    state: e.state,
    visible: e.obj.visible,
    seen: e.inner.visible,
    clip: e.clip,
    pace: e.pace,
  }
}

function applyHunter(h: HunterSnapshot | null) {
  if (!h) return
  const e = roster.find((r) => r.kind === h.kind)
  if (!e) return
  session.hunter = e
  if (!e.obj.visible && h.visible) Object.assign(e, { x: h.x, z: h.z })
  e.state = h.state
  e.obj.visible = h.visible
  mirror = h
  e.clip = h.clip
  e.anim.play(h.clip)
  const natural = ((h.clip === 'run' ? 3.6 : 1.3) * e.cfg.height) / 1.8
  e.anim.setSpeed(h.clip === 'idle' ? e.cfg.animSpeed : clamp(h.pace / natural, 0.35, 1.6))
  e.inner.rotation.y = e.anim.facing()
}

function wire() {
  onStatus((s) => {
    const text = STATUS_TEXT[s]
    byId('inviteStatus').textContent = text
    if (s === 'connected' && net.role === 'host') {
      syncCurrentPlace()
      if (session.status === 'invite') setTimeout(closeInvite, 1200)
    }
    if (net.role === 'guest' || s === 'lost') toast(text)
  })
  on('pose', (m) => {
    remote = m.pose
  })
  on('hunter', (m) => isGuest() && applyHunter(m.hunter))
  on('voice', (m) => {
    const e = session.hunter
    if (e && isGuest()) VOICES[e.kind][m.cue](e.sound)
  })
  on('level', (m) => isGuest() && goLevel(m.n, m.seed))
  on('lobby', () => isGuest() && session.stage?.kind !== 'lobby' && enterLobby())
  on('door', () => isHost() && session.stage?.kind === 'lobby' && goLevel(0))
  on('exit', () => isHost() && session.status === 'play' && reachedExit())
  on('end', () => isGuest() && finish())
  on('caught', () => {
    if (isGuest() && session.hunter && session.status === 'play') caught(session.hunter)
  })
  flowHooks.level = (n, seed) => {
    if (isHost()) send({ t: 'level', n, seed })
  }
  flowHooks.lobby = () => isHost() && send({ t: 'lobby' })
  flowHooks.end = () => isHost() && send({ t: 'end' })
  flowHooks.door = () => {
    if (!isGuest()) return false
    send({ t: 'door' })
    return true
  }
  flowHooks.exit = () => {
    if (!isGuest()) return false
    send({ t: 'exit' })
    return true
  }
  flowHooks.invite = () => {
    const room = newRoom()
    host(room)
    return `${location.origin}${location.pathname}?room=${room}`
  }
}

export async function setupCoop() {
  ghost = await loadBody(scene)
  ghost.root.visible = false
  ghost.camcorder.visible = false
  wire()
}

export function joinIfInvited() {
  const room = roomFromUrl()
  if (room) join(room)
}

export function catchSomeone(e: Entity, remoteTarget: boolean) {
  if (!remoteTarget) return caught(e)
  send({ t: 'caught' })
  hide(e)
}

export function chooseTarget(e: Entity | null) {
  if (!e || !remote || !connected() || !sameRoom()) return aimAt(player, false)
  const mine = Math.hypot(player.x - e.x, player.z - e.z)
  const theirs = Math.hypot(remote.x - e.x, remote.z - e.z)
  const r = {
    x: remote.x,
    z: remote.z,
    yaw: remote.yaw,
    crouch: remote.crouch,
    noise: remote.speed > 3 ? 16 : 4.5,
  }
  if (theirs < mine) aimAt(r, true)
  else aimAt(player, false)
}

function showGhost(dt: number) {
  if (!ghost) return
  const visible = connected() && sameRoom()
  ghost.root.visible = visible
  if (!visible || !remote) {
    ghost.camcorder.visible = false
    return
  }
  const k = damp(12, dt)
  shown.x += (remote.x - shown.x) * k
  shown.z += (remote.z - shown.z) * k
  shown.yaw += wrapAngle(remote.yaw - shown.yaw) * k
  if ((remote.suit ?? 0) !== shown.suit) {
    shown.suit = remote.suit ?? 0
    dyeSuit(ghost, shown.suit)
  }
  shown.speed += (remote.speed - shown.speed) * damp(6, dt)
  const amount = gaitAmount(shown.speed)
  shown.stride += dt * shown.speed * strideRate(amount, remote.run, remote.sideways, remote.forward)
  poseBody(ghost, {
    x: shown.x,
    z: shown.z,
    yaw: shown.yaw,
    phase: shown.stride,
    speed: amount,
    run: remote.run,
    sideways: remote.sideways,
    forward: remote.forward,
    hold: remote.raise,
    crouch: remote.crouch,
    back: 0,
  })
  const foot = Math.floor(shown.stride / Math.PI)
  if (foot !== ghostSteps.last && shown.speed > 0.3)
    footstep(floorSurface(), remote.run > 0.5, spot(shown.x, shown.z, 0.1))
  ghostSteps.last = foot
}

function animateMirroredHunter(dt: number) {
  const e = session.hunter
  if (!e || !session.stage) return
  if (mirror) {
    const k = damp(10, dt)
    e.x += (mirror.x - e.x) * k
    e.z += (mirror.z - e.z) * k
    e.obj.position.set(e.x, 0, e.z)
    e.obj.rotation.set(
      0,
      e.obj.rotation.y + wrapAngle(mirror.yaw - e.obj.rotation.y) * k,
      mirror.lean,
    )
  }
  e.sound ??= emitter()
  placeAt(e.sound, e.x, 1.5, e.z)
  const d = Math.hypot(e.x - player.x, e.z - player.z)
  e.inner.visible =
    e.obj.visible && (d < 3 || session.stage.collision.sees(e.x, e.z, player.x, player.z))
  if (e.inner.visible) e.anim.update(dt)
}

export function coopTick(dt: number) {
  if (!connected()) return
  showGhost(dt)
  if (isGuest()) animateMirroredHunter(dt)
  if ((sendIn -= dt) > 0) return
  sendIn = SEND_EVERY
  send({
    t: 'pose',
    pose: { ...localPose(), lvl: session.level, mode: session.stage?.kind ?? 'lobby' },
  })
  if (isHost()) send({ t: 'hunter', hunter: snapshot(session.hunter) })
}

export function keepApart(collision: Collision) {
  if (!remote || !connected() || !sameRoom()) return
  let dx = player.x - shown.x
  let dz = player.z - shown.z
  let d = Math.hypot(dx, dz)
  const min = PLAYER_RADIUS * 2
  if (d >= min) return
  if (d < 0.01) {
    const side = isHost() ? 1 : -1
    dx = Math.cos(player.yaw) * side
    dz = -Math.sin(player.yaw) * side
    d = 1
  }
  const push = min - d
  const nx = player.x + (dx / d) * push
  const nz = player.z + (dz / d) * push
  if (!collision.blocked(nx, player.z)) player.x = nx
  if (!collision.blocked(player.x, nz)) player.z = nz
}
