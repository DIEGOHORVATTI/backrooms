import { floorSurface } from '../audio/ambience'
import { footstep, spot } from '../audio/sfx'
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED } from '../config'
import { type Body, gaitAmount, loadBody, poseBody, strideRate } from '../player/body'
import { player } from '../player/state'
import { dyeSuit } from '../player/suit'
import { scene } from '../render/renderer'
import { clamp, damp, wrapAngle } from '../util/math'
import type { Collision } from '../world/collision'
import type { Pose } from './protocol'

type Remote = {
  pose: Pose | null
  body: Body | null
  shown: { x: number; z: number; yaw: number; stride: number; speed: number; suit: number }
  foot: number
}

export const remotes = new Map<string, Remote>()

export function localPose(): Pose {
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

export async function addRemote(id: string) {
  const r: Remote = {
    pose: null,
    body: null,
    shown: { x: 0, z: 0, yaw: 0, stride: 0, speed: 0, suit: 0 },
    foot: 0,
  }
  remotes.set(id, r)
  const body = await loadBody(scene)
  if (remotes.get(id) !== r) {
    scene.remove(body.root, body.camcorder)
    return
  }
  body.root.visible = false
  body.camcorder.visible = false
  r.body = body
}

export function removeRemote(id: string) {
  const r = remotes.get(id)
  if (r?.body) scene.remove(r.body.root, r.body.camcorder)
  remotes.delete(id)
}

export function setPose(id: string, pose: Pose) {
  const r = remotes.get(id)
  if (!r) return
  if (!r.pose) Object.assign(r.shown, { x: pose.x, z: pose.z, yaw: pose.yaw })
  r.pose = pose
}

function showOne(r: Remote, here: (p: Pose) => boolean, dt: number) {
  const { body, pose, shown } = r
  if (!body) return
  const visible = !!pose && here(pose)
  body.root.visible = visible
  if (!visible || !pose) {
    body.camcorder.visible = false
    return
  }
  if ((pose.suit ?? 0) !== shown.suit) {
    shown.suit = pose.suit ?? 0
    dyeSuit(body, shown.suit)
  }
  const k = damp(12, dt)
  shown.x += (pose.x - shown.x) * k
  shown.z += (pose.z - shown.z) * k
  shown.yaw += wrapAngle(pose.yaw - shown.yaw) * k
  shown.speed += (pose.speed - shown.speed) * damp(6, dt)
  const amount = gaitAmount(shown.speed)
  shown.stride += dt * shown.speed * strideRate(amount, pose.run, pose.sideways, pose.forward)
  poseBody(body, {
    x: shown.x,
    z: shown.z,
    yaw: shown.yaw,
    phase: shown.stride,
    speed: amount,
    run: pose.run,
    sideways: pose.sideways,
    forward: pose.forward,
    hold: pose.raise,
    crouch: pose.crouch,
    back: 0,
  })
  const foot = Math.floor(shown.stride / Math.PI)
  if (foot !== r.foot && shown.speed > 0.3)
    footstep(floorSurface(), pose.run > 0.5, spot(shown.x, shown.z, 0.1))
  r.foot = foot
}

export function showRemotes(here: (p: Pose) => boolean, dt: number) {
  for (const r of remotes.values()) showOne(r, here, dt)
}

export function remotesHere(here: (p: Pose) => boolean) {
  return [...remotes.entries()].flatMap(([id, r]) =>
    r.pose && here(r.pose) ? [{ id, pose: r.pose, shown: r.shown }] : [],
  )
}

export function keepApart(collision: Collision, here: (p: Pose) => boolean, side: number) {
  const min = PLAYER_RADIUS * 2
  for (const { shown } of remotesHere(here)) {
    let dx = player.x - shown.x
    let dz = player.z - shown.z
    let d = Math.hypot(dx, dz)
    if (d >= min) continue
    if (d < 0.01) {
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
}
