import { emitter, placeAt } from '../audio/audio'
import { VOICES } from '../audio/voices'
import { chase } from '../entities/brain'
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
import { player } from '../player/state'
import { byId, toast } from '../ui/dom'
import { clamp, damp, wrapAngle } from '../util/math'
import type { Collision } from '../world/collision'
import * as ghosts from './ghosts'
import { connected, enterRoom, net, newRoom, on, onPeer, onStatus, roomFromUrl, send } from './link'
import type { HunterSnapshot, Pose } from './protocol'

const SEND_EVERY = 1 / 15

let mirror: HunterSnapshot | null = null
let sendIn = 0

const isHost = () => net.role === 'host' && connected()
const isGuest = () => net.role === 'guest' && connected()
export const runsEntities = () => net.role !== 'guest' || !connected()

const STATUS_TEXT = {
  off: '',
  waiting: 'Esperando o amigo abrir o link...',
  connecting: 'Entrando na sala do amigo...',
  connected: 'AMIGO CONECTADO!',
  lost: 'Os amigos saíram da sala.',
  failed: 'Não deu para conectar. Confira o link e a internet.',
  full: 'A sala está cheia (8 jogadores).',
}

const here = (p: Pose) => p.mode === session.stage?.kind && p.lvl === session.level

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

function wireMessages() {
  on('pose', (m, from) => ghosts.setPose(from, m.pose))
  on('hunter', (m, from) => from === net.host && isGuest() && applyHunter(m.hunter))
  on('voice', (m) => {
    const e = session.hunter
    if (e && isGuest()) VOICES[e.kind][m.cue](e.sound)
  })
  on('level', (m, from) => from === net.host && isGuest() && goLevel(m.n, m.seed))
  on('lobby', (_, from) => {
    if (from === net.host && isGuest() && session.stage?.kind !== 'lobby') enterLobby()
  })
  on('door', () => isHost() && session.stage?.kind === 'lobby' && goLevel(0))
  on('exit', () => isHost() && session.status === 'play' && reachedExit())
  on('end', (_, from) => from === net.host && isGuest() && finish())
  on('caught', (m) => {
    if (m.who !== net.id) return ghosts.vanish(m.who)
    if (session.hunter && session.status === 'play') caught(session.hunter)
  })
}

function wireFlow() {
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
    enterRoom(room)
    return `${location.origin}${location.pathname}?room=${room}`
  }
}

export function setupCoop() {
  onStatus((s) => {
    const text = STATUS_TEXT[s]
    byId('inviteStatus').textContent = text
    if (s === 'connected' && session.status === 'invite') setTimeout(closeInvite, 1200)
    if (net.role === 'guest' || s === 'lost' || s === 'full') toast(text)
  })
  onPeer((id, joined) => {
    if (!joined) return ghosts.removeRemote(id)
    void ghosts.addRemote(id)
    if (net.role === 'host') syncCurrentPlace()
  })
  wireMessages()
  wireFlow()
}

export function joinIfInvited() {
  const room = roomFromUrl()
  if (room) enterRoom(room)
}

export function catchSomeone(e: Entity, who: string | null) {
  if (!who) return caught(e)
  send({ t: 'caught', who })
  ghosts.vanish(who)
  chooseTarget(e)
  chase(e)
}

export function chooseTarget(e: Entity | null) {
  if (!e) return
  let best = Math.hypot(player.x - e.x, player.z - e.z)
  aimAt(player, null)
  if (!connected()) return
  for (const { id, pose } of ghosts.remotesHere(here)) {
    const d = Math.hypot(pose.x - e.x, pose.z - e.z)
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
  if (isGuest()) animateMirroredHunter(dt)
  if ((sendIn -= dt) > 0) return
  sendIn = SEND_EVERY
  send({
    t: 'pose',
    pose: {
      ...ghosts.localPose(),
      lvl: session.level,
      mode: session.status === 'caught' ? 'dead' : (session.stage?.kind ?? 'lobby'),
    },
  })
  if (isHost()) send({ t: 'hunter', hunter: snapshot(session.hunter) })
}

export function keepApart(collision: Collision) {
  if (connected()) ghosts.keepApart(collision, here, net.id < net.host ? 1 : -1)
}
