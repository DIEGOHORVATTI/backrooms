import { floorSurface } from '../audio/ambience'
import { footstep, spot } from '../audio/sfx'
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED } from '../config'
import { type Body, gaitAmount, loadBody, poseBody, strideRate } from '../player/body'
import { player } from '../player/state'
import { dyeSuit } from '../player/suit'
import * as THREE from 'three'
import { scene } from '../render/renderer'
import { clamp, damp, wrapAngle } from '../util/math'
import type { Collision } from '../world/collision'
import { type Item, instance } from '../world/props/catalog'
import type { Pose } from './protocol'

type Remote = {
  pose: Pose | null
  body: Body | null
  shown: { x: number; z: number; yaw: number; stride: number; speed: number; suit: number }
  foot: number
  gone: number
  glow: THREE.Sprite
  prop: { name: string; obj: THREE.Object3D } | null
}

export const remotes = new Map<string, Remote>()

const GONE_MS = 1500
const friendLamp = new THREE.SpotLight(0xe8fff0, 0, 20, 0.42, 0.5, 1.2)
scene.add(friendLamp, friendLamp.target)

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d') as CanvasRenderingContext2D
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(240,255,245,1)')
  g.addColorStop(0.25, 'rgba(220,255,230,0.6)')
  g.addColorStop(1, 'rgba(200,255,220,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

const glowMaterial = new THREE.SpriteMaterial({
  map: glowTexture(),
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
})

const alive = (r: Remote, here: (p: Pose) => boolean) =>
  !!r.pose && here(r.pose) && performance.now() > r.gone

export function vanish(id: string) {
  const r = remotes.get(id)
  if (r) r.gone = performance.now() + GONE_MS
}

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
    suit: player.suitOverride ?? player.suit,
    lamp: player.nightShot && player.cameraOn,
    lift: player.jumpY,
    prop: player.disguise ?? undefined,
  }
}

export async function addRemote(id: string) {
  const r: Remote = {
    pose: null,
    body: null,
    shown: { x: 0, z: 0, yaw: 0, stride: 0, speed: 0, suit: 0 },
    foot: 0,
    gone: 0,
    glow: new THREE.Sprite(glowMaterial),
    prop: null,
  }
  r.glow.scale.setScalar(0.7)
  r.glow.visible = false
  scene.add(r.glow)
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
  if (r) scene.remove(r.glow)
  if (r?.prop) scene.remove(r.prop.obj)
  remotes.delete(id)
}

export function setPose(id: string, pose: Pose) {
  const r = remotes.get(id)
  if (!r) return
  if (!r.pose) Object.assign(r.shown, { x: pose.x, z: pose.z, yaw: pose.yaw })
  r.pose = pose
}

function wearProp(r: Remote, name: string | undefined) {
  if ((r.prop?.name ?? undefined) === name) return
  if (r.prop) scene.remove(r.prop.obj)
  r.prop = name ? { name, obj: instance(name as Item) } : null
  if (r.prop) scene.add(r.prop.obj)
}

export function huntTargets(here: (p: Pose) => boolean) {
  return [...remotes.entries()].flatMap(([id, r]) => {
    const obj = r.prop?.obj ?? r.body?.root
    return obj && alive(r, here) ? [{ id, obj }] : []
  })
}

function showOne(r: Remote, here: (p: Pose) => boolean, dt: number) {
  const { body, pose, shown } = r
  if (!body) return
  const visible = alive(r, here)
  wearProp(r, visible ? pose?.prop : undefined)
  body.root.visible = visible && !r.prop
  r.glow.visible = visible && !!pose?.lamp && !r.prop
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
  if (r.prop) {
    r.prop.obj.position.set(shown.x, pose.lift ?? 0, shown.z)
    r.prop.obj.rotation.y = shown.yaw
    body.camcorder.visible = false
  } else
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
      lift: pose.lift,
      back: 0,
    })
  if (r.glow.visible)
    r.glow.position.set(
      shown.x - Math.sin(shown.yaw) * 0.4,
      1.55,
      shown.z - Math.cos(shown.yaw) * 0.4,
    )
  const foot = Math.floor(shown.stride / Math.PI)
  if (foot !== r.foot && shown.speed > 0.3)
    footstep(floorSurface(), pose.run > 0.5, spot(shown.x, shown.z, 0.1))
  r.foot = foot
}

function aimFriendLamp() {
  let best: Remote | null = null
  let bestD = Infinity
  for (const r of remotes.values()) {
    if (!r.glow.visible) continue
    const d = Math.hypot(r.shown.x - player.x, r.shown.z - player.z)
    if (d < bestD) [best, bestD] = [r, d]
  }
  friendLamp.intensity = best ? 30 : 0
  if (!best) return
  const { x, z, yaw } = best.shown
  friendLamp.position.set(x, 1.55, z)
  friendLamp.target.position.set(x - Math.sin(yaw) * 4, 1.0, z - Math.cos(yaw) * 4)
  friendLamp.target.updateMatrixWorld()
}

export function showRemotes(here: (p: Pose) => boolean, dt: number) {
  for (const r of remotes.values()) showOne(r, here, dt)
  aimFriendLamp()
}

export function remotesHere(here: (p: Pose) => boolean) {
  return [...remotes.entries()].flatMap(([id, r]) =>
    r.pose && alive(r, here) ? [{ id, pose: r.pose, shown: r.shown }] : [],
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
