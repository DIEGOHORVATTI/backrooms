import { emitter, placeAt } from '../audio/audio'
import { chase } from '../entities/brain'
import { roster } from '../entities/roster'
import { aimAt } from '../entities/target'
import type { Entity } from '../entities/types'
import { caught, closeInvite, flowHooks } from '../game/flow'
import { session } from '../game/session'
import { player } from '../player/state'
import { byId, toast } from '../ui/dom'
import { clamp, damp, wrapAngle } from '../util/math'
import type { Collision } from '../world/collision'
import { setDoorLabel } from '../world/lobby'
import * as ghosts from './ghosts'
import { onCassette } from '../platform/cassette'
import {
  connected,
  enterRoom,
  invitedRoom,
  net,
  newRoom,
  on,
  onPeer,
  onStatus,
  openCassetteRoom,
  roomFromUrl,
  send,
} from './link'
import type { HunterSnapshot, Pose } from './protocol'

const SEND_EVERY = 1 / 15

export const coopHooks = {
  caught: (_who: string) => false,
  cost: (_id: string, d: number) => d,
}

let mirror: HunterSnapshot | null = null
let sendIn = 0

const STATUS_TEXT = {
  off: '',
  waiting: 'Esperando o amigo abrir o link...',
  connecting: 'Entrando na sala do amigo...',
  connected: 'AMIGO CONECTADO!',
  lost: 'Os amigos saíram da sala.',
  failed: 'Não deu para conectar. Confira o link e a internet.',
  full: 'A sala está cheia (8 jogadores).',
  locked: 'Para jogar com amigos, desbloqueie o jogo completo.',
}

export const here = (p: Pose) => p.mode === session.stage?.kind && p.lvl === session.level

export function runner() {
  const ids = ghosts.remotesHere(here).map((r) => r.id)
  return ids.reduce((a, b) => (b < a ? b : a), net.id)
}

export const runsEntities = () => !connected() || runner() === net.id

function hash(text: string) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

function relabelLobby() {
  const group = connected() ? net.peers.size + 1 : 1
  setDoorLabel('solo', group > 1 ? `EM GRUPO (${group})` : 'SOZINHO')
  setDoorLabel('invite', group > 1 ? 'CHAMAR MAIS' : 'COM AMIGO')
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
  if (!e || e !== session.hunter) return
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

function wireMessages() {
  on('pose', (m, from) => ghosts.setPose(from, m.pose))
  on('hunter', (m, from) => {
    if (m.lvl !== session.level) return
    if (from === runner() && !runsEntities()) applyHunter(m.hunter)
  })
  on('caught', (m) => {
    if (coopHooks.caught(m.who)) return
    if (m.who !== net.id) return ghosts.vanish(m.who)
    if (session.hunter && session.status === 'play') caught(session.hunter)
  })
}

export function setupCoop() {
  onStatus((s) => {
    const text = STATUS_TEXT[s]
    byId('inviteStatus').textContent = text
    if (onCassette) byId('inviteLink').textContent = net.room ? `SALA ${net.room}` : '...'
    if (s === 'connected' && session.status === 'invite') setTimeout(closeInvite, 1200)
    if (net.role === 'guest' || s === 'lost' || s === 'full') toast(text)
    relabelLobby()
  })
  onPeer((id, joined) => {
    if (joined) void ghosts.addRemote(id)
    else ghosts.removeRemote(id)
    relabelLobby()
  })
  wireMessages()
  const solo = flowHooks.seed
  flowHooks.seed = (n) => (net.room ? hash(`${net.room}:${n}`) : solo(n))
  flowHooks.invite = () => {
    if (onCassette) {
      if (!connected()) void openCassetteRoom(null)
      return net.room && connected() ? `SALA ${net.room}` : '...'
    }
    const room = net.room && connected() ? net.room : newRoom()
    if (room !== net.room || !connected()) enterRoom(room)
    return `${location.origin}${location.pathname}?room=${room}`
  }
}

export async function joinIfInvited() {
  if (!onCassette) {
    const room = roomFromUrl()
    if (room) enterRoom(room)
    return
  }
  const room = await invitedRoom()
  if (room) await openCassetteRoom(room)
}

export function catchSomeone(e: Entity, who: string | null) {
  if (!who) return session.status === 'play' && caught(e)
  send({ t: 'caught', who })
  ghosts.vanish(who)
  chooseTarget(e)
  chase(e)
}

export function chooseTarget(e: Entity | null) {
  if (!e) return
  let best = Infinity
  aimAt({ x: 1e6, z: 1e6, yaw: 0, noise: 0 }, null)
  if (session.status === 'play') {
    best = coopHooks.cost(net.id, Math.hypot(player.x - e.x, player.z - e.z))
    if (best < Infinity) aimAt(player, null)
  }
  if (!connected()) return
  for (const { id, pose } of ghosts.remotesHere(here)) {
    const d = coopHooks.cost(id, Math.hypot(pose.x - e.x, pose.z - e.z))
    if (d >= best) continue
    best = d
    const noise = pose.speed > 3 ? 16 : 4.5
    aimAt({ x: pose.x, z: pose.z, yaw: pose.yaw, noise }, id)
  }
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
  ghosts.showRemotes(here, dt)
  const runs = runsEntities()
  if (!runs) animateMirroredHunter(dt)
  else mirror = null
  if ((sendIn -= dt) > 0) return
  sendIn = SEND_EVERY
  send({
    t: 'pose',
    pose: {
      ...ghosts.localPose(),
      lvl: session.level,
      mode: session.status === 'play' ? (session.stage?.kind ?? 'lobby') : session.status,
    },
  })
  if (runs && session.hunter)
    send({ t: 'hunter', lvl: session.level, hunter: snapshot(session.hunter) })
}

export function keepApart(collision: Collision) {
  if (connected()) ghosts.keepApart(collision, here, hash(net.id) % 2 ? 1 : -1)
}
