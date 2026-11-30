import { emitter, later, placeAt, thump } from '../audio/audio'
import { sting } from '../audio/sfx'
import { VOICES } from '../audio/voices'
import { HEAR_RUN, SIGHT_RANGE } from '../config'
import { target, targetForward } from './target'
import { between, clamp, damp, wrapAngle } from '../util/math'
import type { Stage } from '../world/stage'
import { behindPlayer, hidingSpot, openVantage, peekSpot, route } from './spots'
import type { Entity } from './types'

const PEEK_CHANCE = 0.75
const STARE_BEFORE_DECIDING = 1.4
const TOO_CLOSE = 4.5
const CATCH_DISTANCE = 0.95
const LOSE_TRACK_AFTER = 6
const BEHIND_CHANCE = 0.22
const LURK_STARE = 0.6
const PEEK_LEAN = 0.24
const VIEW_CONE = Math.cos(0.65)

export type Senses = { dist: number; dx: number; dz: number; sight: boolean; seen: boolean }

export type Cue = 'near' | 'chase'

export const brainEvents = { voice: (_e: Entity, _cue: Cue) => {} }

function speak(e: Entity, cue: Cue) {
  VOICES[e.kind][cue](e.sound)
  brainEvents.voice(e, cue)
}

export function hide(e: Entity, timer = between(e.cfg.rest[0], e.cfg.rest[1])) {
  Object.assign(e, { state: 'hidden', timer, path: [], seenFor: 0, peek: null, lurking: false })
  e.obj.visible = false
}

function leave(e: Entity, stage: Stage) {
  const spot = hidingSpot(stage, e)
  if (!spot) return hide(e)
  e.state = 'leave'
  e.path = route(stage, e, spot[0], spot[1])
}

export function chase(e: Entity) {
  Object.assign(e, { state: 'chase', lostFor: 0, repathIn: 0, lastSeen: [target.x, target.z] })
  speak(e, 'chase')
}

export function hound(e: Entity) {
  if (e.state === 'hidden') e.timer = Math.min(e.timer, 0.5)
  else if (e.state !== 'chase') chase(e)
  else Object.assign(e, { lostFor: 0, lastSeen: [target.x, target.z] })
}

function decide(e: Entity, stage: Stage, close: boolean) {
  const chance = close ? Math.min(0.8, e.cfg.chaseChance * 2) : e.cfg.chaseChance
  if (Math.random() < chance) chase(e)
  else leave(e, stage)
}

function lurkBehind(e: Entity, stage: Stage) {
  const spot = Math.random() < BEHIND_CHANCE ? behindPlayer(stage) : null
  if (!spot) return false
  Object.assign(e, {
    x: spot[0],
    z: spot[1],
    state: 'stalk',
    timer: between(8, 14),
    path: [],
    seenFor: 0,
    peek: null,
    lurking: true,
  })
  e.obj.rotation.y = Math.atan2(target.x - e.x, target.z - e.z)
  e.obj.visible = true
  e.anim.play('idle')
  placeAt(e.sound, e.x, 1.5, e.z)
  return true
}

function appear(e: Entity, stage: Stage, others: readonly Entity[]) {
  if (lurkBehind(e, stage)) return true
  const peek = Math.random() < PEEK_CHANCE ? peekSpot(stage) : null
  const spot = peek ? [peek.x, peek.z] : openVantage(stage, others)
  if (!spot) {
    e.timer = 2
    return false
  }
  Object.assign(e, {
    x: spot[0],
    z: spot[1],
    state: 'stalk',
    timer: peek ? between(7, 13) : between(10, 20),
    path: [],
    seenFor: 0,
    lurking: false,
    peek: peek && { x: peek.headX - peek.x, z: peek.headZ - peek.z },
  })
  e.obj.rotation.y = Math.atan2(target.x - e.x, target.z - e.z)
  e.obj.visible = true
  e.anim.play('idle')
  placeAt(e.sound, e.x, 1.5, e.z)
  later(between(0.5, 2.5), () => speak(e, 'near'))
  return true
}

function sense(e: Entity, stage: Stage): Senses {
  const dx = target.x - e.x
  const dz = target.z - e.z
  const dist = Math.hypot(dx, dz)
  const headX = e.x + (e.peek?.x ?? 0)
  const headZ = e.z + (e.peek?.z ?? 0)
  const sight = dist < SIGHT_RANGE && stage.collision.sees(headX, headZ, target.x, target.z)
  const f = targetForward()
  const seen = sight && (-dx * f.x - dz * f.z) / Math.max(dist, 1e-3) > VIEW_CONE
  return { dist, dx, dz, sight, seen }
}

function stalk(e: Entity, stage: Stage, s: Senses, dt: number) {
  if (s.seen) {
    if (e.seenFor === 0) sting(e.lurking ? 1 : 0.6)
    e.seenFor += dt
    e.path = []
    if (e.lurking && e.seenFor > LURK_STARE) decide(e, stage, true)
    else if (e.seenFor > STARE_BEFORE_DECIDING || s.dist < TOO_CLOSE)
      decide(e, stage, s.dist < TOO_CLOSE)
  } else if (e.lurking) {
    e.path = []
  } else if (e.peek) {
    if (s.dist < TOO_CLOSE) decide(e, stage, true)
  } else if (s.dist > 3.5) {
    if (!e.path.length || (e.repathIn -= dt) <= 0) {
      e.path = route(stage, e, target.x, target.z)
      e.repathIn = 1
    }
    if (target.noise >= HEAR_RUN && s.dist < 12 && Math.random() < dt * 0.6) chase(e)
  } else decide(e, stage, true)
  if (e.state === 'stalk' && e.timer <= 0) leave(e, stage)
  return e.state === 'stalk' && !s.seen && !e.peek && !e.lurking && s.dist > 3.5 ? e.cfg.creep : 0
}

function pursue(e: Entity, stage: Stage, s: Senses, dt: number, onCatch: (e: Entity) => void) {
  e.peek = null
  if (s.sight) {
    e.lostFor = 0
    e.lastSeen = [target.x, target.z]
  } else if ((e.lostFor += dt) > LOSE_TRACK_AFTER) {
    leave(e, stage)
    return null
  }
  if ((e.repathIn -= dt) <= 0) {
    e.path =
      s.dist < 3.84 && s.sight
        ? [[target.x, target.z]]
        : route(stage, e, e.lastSeen[0], e.lastSeen[1])
    e.repathIn = 0.3
  }
  if (s.dist < CATCH_DISTANCE) {
    onCatch(e)
    return null
  }
  return e.cfg.chase
}

function walk(e: Entity, s: Senses, speed: number, dt: number) {
  let heading = Math.atan2(s.dx, s.dz)
  let moved = 0
  if (speed > 0 && e.path.length) {
    const [tx, tz] = e.path[0]
    const vx = tx - e.x
    const vz = tz - e.z
    const len = Math.hypot(vx, vz)
    if (len < 0.15) e.path.shift()
    else {
      const step = Math.min(len, speed * dt)
      e.x += (vx / len) * step
      e.z += (vz / len) * step
      heading = Math.atan2(vx, vz)
      moved = step / dt
    }
  }
  e.obj.rotation.y += wrapAngle(heading - e.obj.rotation.y) * damp(6, dt)
  e.obj.position.set(e.x, 0, e.z)
  return moved
}

function lean(e: Entity, dt: number) {
  let tilt = 0
  if (e.peek && e.state === 'stalk') {
    const yaw = e.obj.rotation.y
    tilt = -PEEK_LEAN * Math.sign(e.peek.x * Math.cos(yaw) - e.peek.z * Math.sin(yaw))
  }
  e.obj.rotation.z += (tilt - e.obj.rotation.z) * damp(3, dt)
}

function animate(e: Entity, s: Senses, speed: number, dt: number) {
  e.pace += (speed - e.pace) * damp(8, dt)
  e.clip = e.pace < 0.2 ? 'idle' : e.state === 'chase' && e.pace > 1.6 ? 'run' : 'walk'
  e.anim.play(e.clip)
  const natural = ((e.clip === 'run' ? 3.6 : 1.3) * e.cfg.height) / 1.8
  e.anim.setSpeed(e.clip === 'idle' ? e.cfg.animSpeed : clamp(e.pace / natural, 0.35, 1.6))
  e.inner.rotation.y += wrapAngle(e.anim.facing() - e.inner.rotation.y) * damp(10, dt)
  e.inner.visible = s.dist < 3 || s.sight
  if (e.inner.visible) {
    e.anim.update(dt + e.skipped)
    e.skipped = 0
  } else e.skipped = Math.min(e.skipped + dt, 1)
  if (speed > 0 && (e.stepIn -= dt * speed) <= 0) {
    e.stepIn = 1.5
    const loud = e.state === 'chase' ? 1.5 : 1
    if (e.cfg.step) thump(e.cfg.step.freq, e.cfg.step.volume * loud, 0.22, e.sound)
    VOICES[e.kind].move?.(e.sound)
  }
  placeAt(e.sound, e.x, 1.5, e.z)
}

export function think(
  e: Entity,
  stage: Stage,
  others: readonly Entity[],
  dt: number,
  onCatch: (e: Entity) => void,
) {
  e.sound ??= emitter()
  e.timer -= dt
  if (e.state === 'hidden' && (e.timer > 0 || !appear(e, stage, others))) return
  const s = sense(e, stage)
  let speed = e.state === 'stalk' ? stalk(e, stage, s, dt) : 0
  if (e.state === 'leave') {
    if (!s.sight || !e.path.length) return hide(e)
    speed = e.cfg.leave
  } else if (e.state === 'chase') {
    const pace = pursue(e, stage, s, dt, onCatch)
    if (pace === null) return
    speed = pace
  }
  speed = walk(e, s, speed, dt)
  lean(e, dt)
  animate(e, s, speed, dt)
}
