import { floorSurface } from '../audio/ambience'
import { level, listenFrom } from '../audio/audio'
import { footstep } from '../audio/sfx'
import { EYE_HEIGHT, HEAR_RUN, HEAR_WALK, RUN_SPEED, STAMINA, WALK_SPEED } from '../config'
import { camera } from '../render/renderer'
import { clamp, damp } from '../util/math'
import type { Collision } from '../world/collision'
import { type Body, type Pose, gaitAmount, poseBody, strideRate } from './body'
import { updateCamcorder } from './camcorder'
import { readMove } from './input'
import { player } from './state'

const BACKWARD_RUN = 0.75
const JUMP_SPEED = 4
const GRAVITY = 13

function move(dt: number, collision: Collision) {
  const input = readMove()
  if (player.frozen) Object.assign(input, { forward: 0, strafe: 0, moving: false, jump: false })
  const running = input.run && input.moving && player.stamina > 0.1
  player.stamina = clamp(player.stamina + (running ? -dt : dt * 0.6), 0, STAMINA)
  const speed = running ? RUN_SPEED * (input.forward < -0.2 ? BACKWARD_RUN : 1) : WALK_SPEED
  const sin = Math.sin(player.yaw)
  const cos = Math.cos(player.yaw)
  const tx = (-sin * input.forward + cos * input.strafe) * speed
  const tz = (-cos * input.forward - sin * input.strafe) * speed
  const k = damp(running ? 5 : 7, dt)
  player.vx += (tx - player.vx) * k
  player.vz += (tz - player.vz) * k
  const nx = player.x + player.vx * dt
  const nz = player.z + player.vz * dt
  const stuck = collision.blocked(player.x, player.z)
  if (!stuck && collision.blocked(nx, player.z)) player.vx = 0
  else player.x = nx
  if (!stuck && collision.blocked(player.x, nz)) player.vz = 0
  else player.z = nz
  jump(dt, input.jump)
  return running
}

function jump(dt: number, pressed: boolean) {
  if (pressed && player.jumpY === 0) player.jumpV = JUMP_SPEED
  if (player.jumpY === 0 && player.jumpV <= 0) return
  player.jumpV -= GRAVITY * dt
  player.jumpY = Math.max(0, player.jumpY + player.jumpV * dt)
  if (player.jumpY > 0) return
  player.jumpV = 0
  footstep(floorSurface(), true)
}

function gait(speed: number): Pick<Pose, 'speed' | 'run' | 'sideways' | 'forward'> {
  const sin = Math.sin(player.yaw)
  const cos = Math.cos(player.yaw)
  const moving = speed > 0.05
  return {
    speed: gaitAmount(speed),
    run: clamp((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED), 0, 1),
    sideways: moving ? -(player.vx * cos + player.vz * -sin) / speed : 0,
    forward: moving ? (player.vx * -sin + player.vz * -cos) / speed : 1,
  }
}

function footsteps(dt: number, speed: number, running: boolean) {
  const before = player.stride
  const g = gait(speed)
  player.stride += dt * speed * strideRate(g.speed, g.run, g.sideways, g.forward)
  player.noise = speed > 3 ? HEAR_RUN : speed > 0.3 ? HEAR_WALK : 0
  const footDown = Math.floor(before / Math.PI) !== Math.floor(player.stride / Math.PI)
  if (speed > 0.3 && footDown) footstep(floorSurface(), running)
}

function placeCamera(dt: number, speed: number, running: boolean, t: number) {
  player.yawVelocity *= Math.exp(-dt * 10)
  player.roll += (clamp(player.yawVelocity * 1.5, -0.06, 0.06) - player.roll) * damp(6, dt)
  const sway = Math.min(1, speed / 2)
  const bobY = Math.sin(player.stride * 2) * 0.035 * sway
  const bobX = Math.cos(player.stride) * 0.025 * sway
  const breathing = Math.sin(t * 1.6) * 0.013
  camera.position.set(
    player.x + Math.cos(player.yaw) * bobX,
    (player.eye ?? EYE_HEIGHT) + player.jumpY + bobY + breathing,
    player.z - Math.sin(player.yaw) * bobX,
  )
  camera.rotation.set(
    player.pitch + breathing * 0.6,
    player.yaw,
    player.roll + Math.sin(player.stride) * 0.006,
  )
  const fov = running ? 78 : 72
  camera.fov += (fov - camera.fov) * damp(player.cameraOn ? 3 : 4, dt)
  camera.updateProjectionMatrix()
}

function poseOwnBody(body: Body, speed: number) {
  const g = gait(speed)
  const run = g.run
  poseBody(body, {
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    phase: player.stride,
    ...g,
    hold: player.cameraRaise,
    firstPerson: true,
    lift: player.jumpY,
    back: 0.17 + Math.max(0, -player.pitch) * 0.11 + 0.32 * run,
  })
  if (player.cameraOn) body.camcorder.visible = false
}

function breathe(speed: number, running: boolean, t: number) {
  const tired = player.stamina < STAMINA * 0.5
  level(
    'breath',
    tired
      ? (1 - player.stamina / STAMINA) * 0.25 * (0.6 + 0.4 * Math.sin(t * 5))
      : 0.035 * Math.max(0, Math.sin(t * 1.6)) ** 2,
    0.1,
  )
  const wind =
    player.cameraOn || running
      ? clamp((speed / RUN_SPEED) * 0.22 + Math.abs(player.yawVelocity) * 0.8, 0, 0.35)
      : 0
  level('wind', wind, 0.08)
}

export function updatePlayer(dt: number, t: number, collision: Collision, body: Body) {
  const running = move(dt, collision)
  const speed = Math.hypot(player.vx, player.vz)
  footsteps(dt, speed, running)
  placeCamera(dt, speed, running, t)
  updateCamcorder(dt)
  poseOwnBody(body, speed)
  breathe(speed, running, t)
  listenFrom(player.x, player.z, player.yaw)
}
