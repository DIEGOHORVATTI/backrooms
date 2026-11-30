import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { gltfLoader } from '../render/gltf'
import * as THREE from 'three'
import { wrapAngle } from '../util/math'

const HEIGHT = 1.78
const LEG = HEIGHT * 0.46
const WALK_GAIT = 1.7
const CAMCORDER_SIZE = 0.36
const POCKET_PHASE = 0.35
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky']
const FINGER_JOINTS: [number, number][] = [
  [1, 1.0],
  [2, 1.2],
  [3, 0.9],
]

const dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize()
const POCKET_UP = dir(-0.32, -1, -0.28)
const POCKET_FORE = dir(0.12, -1, 0.2)
const HOLD = { up: dir(-0.45, -0.35, 0.8), fore: dir(0.35, 0.75, 0.45) }
const BELT = new THREE.Vector3(-0.21, 0.92, 0.04)
const LOW_HOLD = { up: dir(-0.3, -0.9, 0.3), fore: dir(0.2, 0.05, 0.95) }

const va = new THREE.Vector3()
const vb = new THREE.Vector3()
const vd = new THREE.Vector3()
const ve = new THREE.Vector3()
const q = new THREE.Quaternion()
const qWorld = new THREE.Quaternion()
const qParent = new THREE.Quaternion()

export type Body = {
  root: THREE.Group
  bones: Record<string, THREE.Bone>
  camcorder: THREE.Group
}

export type Pose = {
  x: number
  z: number
  yaw: number
  phase: number
  speed: number
  run: number
  sideways: number
  forward: number
  hold: number
  back: number
  firstPerson?: boolean
  lift?: number
}

function rotateInWorld(bone: THREE.Object3D, rotation: THREE.Quaternion) {
  bone.getWorldQuaternion(qWorld).premultiply(rotation)
  ;(bone.parent as THREE.Object3D).getWorldQuaternion(qParent).invert()
  bone.quaternion.copy(qParent.multiply(qWorld))
  bone.updateMatrixWorld(true)
}

function aim(bone: THREE.Bone | undefined, child: THREE.Bone | undefined, target: THREE.Vector3) {
  if (!bone || !child) return
  bone.getWorldPosition(va)
  child.getWorldPosition(vb)
  rotateInWorld(bone, q.setFromUnitVectors(vb.sub(va).normalize(), target))
}

function curlHand(bones: Body['bones'], side: 'Left' | 'Right', amount: number) {
  const index = bones[`${side}HandIndex1`]
  const pinky = bones[`${side}HandPinky1`]
  if (!index || !pinky) return
  const sign = side === 'Right' ? 1 : -1
  const axis = index.getWorldPosition(va).sub(pinky.getWorldPosition(vb)).normalize().clone()
  for (const f of FINGERS)
    for (const [j, k] of FINGER_JOINTS) {
      const bone = bones[`${side}Hand${f}${j}`]
      if (bone) rotateInWorld(bone, q.setFromAxisAngle(axis, sign * amount * k))
    }
  const thumb = bones[`${side}HandThumb2`]
  if (thumb) rotateInWorld(thumb, q.setFromAxisAngle(axis, sign * amount * 0.5))
}

async function loadCamcorder(loader: GLTFLoader) {
  const model = (await loader.loadAsync('assets/models/camcorder.glb')).scene
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  model.scale.setScalar(CAMCORDER_SIZE / Math.max(size.x, size.y, size.z))
  model.position.copy(box.getCenter(new THREE.Vector3()).multiplyScalar(-model.scale.x))
  model.traverse((o) => {
    o.frustumCulled = false
  })
  const holder = new THREE.Group()
  holder.add(model)
  return holder
}

export async function loadBody(scene: THREE.Scene): Promise<Body> {
  const loader = gltfLoader()
  const [suit, camcorder] = await Promise.all([
    loader.loadAsync('assets/models/player.glb'),
    loadCamcorder(loader),
  ])
  const model = suit.scene
  const box = new THREE.Box3().setFromObject(model)
  const s = HEIGHT / box.getSize(new THREE.Vector3()).y
  model.scale.setScalar(s)
  model.position.y = -box.min.y * s
  const root = new THREE.Group()
  root.add(model)
  const bones: Body['bones'] = {}
  model.traverse((o) => {
    o.frustumCulled = false
    o.castShadow = true
    if (o instanceof THREE.Bone) bones[o.name.replace(/_\d+$/, '')] = o
  })
  for (const b of Object.values(bones)) b.userData.bind = b.quaternion.clone()
  scene.add(root, camcorder)
  return { root, bones, camcorder }
}

export const gaitAmount = (speed: number) => THREE.MathUtils.clamp(speed / WALK_GAIT, 0, 1.3)

export function strideRate(gait: number, run: number, sideways: number, forward: number) {
  const a = (0.5 + 0.25 * run) * gait * Math.hypot(forward, 0.7 * sideways)
  const step = Math.max(0.2, (2 * LEG * a) / Math.hypot(1, a))
  return Math.PI / step
}

const smooth = (t: number) => THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(t, 0, 1), 0, 1)

function poseLegs(b: Body['bones'], st: Pose, world: (v: THREE.Vector3) => THREE.Vector3) {
  const { run, speed, sideways: mx, forward: mz } = st
  for (const [side, sx, offset] of [
    ['Left', 1, 0],
    ['Right', -1, Math.PI],
  ] as const) {
    const ph = st.phase + offset
    const swing = Math.sin(ph) * (0.5 + 0.25 * run) * speed
    const lift = Math.max(0, Math.cos(ph)) * (0.8 + 0.6 * run) * speed + 0.06
    const ownSide = (x: number, margin: number) => sx * Math.max(margin, sx * x)
    const stance = 0.07 + 0.06 * Math.abs(mx) * speed
    const thighX = ownSide(sx * stance + mx * swing * 0.7, 0.04)
    const shinX = ownSide(mx * swing * 0.5, -0.02)
    const tuck = smooth((st.lift ?? 0) * 3)
    const up = dir(thighX, -1, mz * swing + lift * 0.25)
      .lerp(dir(sx * 0.12, -0.55, 0.8), tuck)
      .normalize()
    const low = dir(shinX, -1, mz * swing * 0.8 - lift * Math.max(Math.abs(mz), 0.35))
      .lerp(dir(0, -1, -0.5), tuck)
      .normalize()
    aim(b[`${side}UpLeg`], b[`${side}Leg`], world(up))
    aim(b[`${side}Leg`], b[`${side}Foot`], world(low))
    aim(b[`${side}Foot`], b[`${side}ToeBase`], world(dir(0, -0.45, 1)))
  }
}

function poseArms(
  b: Body['bones'],
  st: Pose,
  world: (v: THREE.Vector3) => THREE.Vector3,
  sway: number,
  breath: number,
) {
  const { run, speed, sideways: mx, forward: mz } = st
  const toPocket = smooth(st.hold / POCKET_PHASE)
  const rise = smooth((st.hold - POCKET_PHASE) / (1 - POCKET_PHASE))
  for (const [side, sx, offset] of [
    ['Left', 1, 0],
    ['Right', -1, Math.PI],
  ] as const) {
    const swing = -Math.sin(st.phase + offset) * (0.35 + 0.35 * run) * speed * Math.abs(mz)
    const open = sx * (0.18 + 0.1 * Math.abs(mx) * speed + 0.03 * breath)
    const relaxedUp = dir(open + sway, -1, swing)
    const relaxedFore = dir(sx * 0.06 + sway * 1.6, -1 + 0.7 * run, 0.3 + swing * 0.5 + 0.6 * run)
    if (side === 'Right' && st.hold < POCKET_PHASE) {
      vd.copy(relaxedUp).lerp(POCKET_UP, toPocket)
      ve.copy(relaxedFore).lerp(POCKET_FORE, toPocket)
    } else if (side === 'Right') {
      const hold = st.firstPerson ? LOW_HOLD : HOLD
      vd.copy(POCKET_UP).lerp(hold.up, rise)
      ve.copy(POCKET_FORE).lerp(hold.fore, rise)
    } else {
      vd.copy(relaxedUp)
      ve.copy(relaxedFore)
    }
    const air = smooth((st.lift ?? 0) * 3) * (1 - rise)
    vd.lerp(dir(sx * 0.6, -0.15, 0.25), air)
    ve.lerp(dir(sx * 0.35, 0.05, 0.7), air)
    aim(b[`${side}Arm`], b[`${side}ForeArm`], world(vd.normalize()))
    aim(b[`${side}ForeArm`], b[`${side}Hand`], world(ve.normalize()))
  }
  return rise
}

function holdCamcorder(body: Body, hold: number, rise: number) {
  const hand = body.bones.RightHand
  const grabbed = hold > 0.3
  curlHand(body.bones, 'Right', grabbed ? 1.05 : 0.25)
  curlHand(body.bones, 'Left', 0.25)
  body.camcorder.visible = true
  const facing = body.root.quaternion
  if (!grabbed || !hand) {
    body.camcorder.position.copy(BELT).applyQuaternion(facing).add(body.root.position)
    body.camcorder.quaternion.copy(facing).multiply(q.setFromAxisAngle(vb.set(0, 1, 0), Math.PI))
    body.camcorder.rotateX(-1.3)
    return
  }
  hand.getWorldPosition(body.camcorder.position)
  body.camcorder.position.add(va.set(-0.06, 0.02, 0.1).applyQuaternion(facing))
  body.camcorder.quaternion.copy(facing).multiply(q.setFromAxisAngle(vb.set(0, 1, 0), Math.PI))
  body.camcorder.rotateX(-1.3 * (1 - rise))
}

const NECK_LIMIT = 1.4
const START_TURN = 0.9
const TURN_SPEED = 4.5
const turns = new WeakMap<
  Body,
  {
    yaw: number
    at: number
    phase: number
    turning: boolean
    rate: number
    look: number
    sway: number
  }
>()

function bodyYaw(body: Body, st: Pose) {
  const now = performance.now() / 1000
  const turn = turns.get(body) ?? {
    yaw: st.yaw,
    at: now,
    phase: 0,
    turning: false,
    rate: 0,
    look: st.yaw,
    sway: 0,
  }
  turns.set(body, turn)
  const dt = Math.max(1e-3, Math.min(now - turn.at, 0.1))
  turn.at = now
  const lookRate = wrapAngle(st.yaw - turn.look) / dt
  turn.look = st.yaw
  const lag = Math.max(-0.45, Math.min(0.45, -lookRate * 0.12))
  turn.sway += (lag - turn.sway) * Math.min(1, dt * 5)
  const before = turn.yaw
  const diff = wrapAngle(st.yaw - turn.yaw)
  const standing = st.speed < 0.15 && st.hold < 0.3
  if (!standing) {
    turn.turning = false
    turn.yaw += diff * Math.min(1, dt * 10)
  } else {
    if (Math.abs(diff) > START_TURN) turn.turning = true
    if (turn.turning) turn.yaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * TURN_SPEED)
    if (Math.abs(wrapAngle(st.yaw - turn.yaw)) < 0.06) turn.turning = false
  }
  const left = wrapAngle(st.yaw - turn.yaw)
  if (Math.abs(left) > NECK_LIMIT) turn.yaw += left - Math.sign(left) * NECK_LIMIT
  turn.rate = standing ? wrapAngle(turn.yaw - before) / dt : 0
  turn.phase += dt * Math.min(Math.abs(turn.rate), 6) * 2.4
  return turn
}

function stepping(st: Pose, rate: number, phase: number): Pose {
  if (Math.abs(rate) < 0.3) return st
  const amount = Math.min(0.55, Math.abs(rate) * 0.18)
  return { ...st, phase, speed: amount, run: 0, sideways: -Math.sign(rate), forward: 0.2 }
}

function turnHead(bones: Body['bones'], neck: number) {
  if (Math.abs(neck) < 1e-3) return
  if (bones.Neck) rotateInWorld(bones.Neck, q.setFromAxisAngle(vb.set(0, 1, 0), neck * 0.4))
  if (bones.Head) rotateInWorld(bones.Head, q.setFromAxisAngle(vb.set(0, 1, 0), neck * 0.6))
}

export function poseBody(body: Body, st: Pose) {
  const { root, bones } = body
  const turn = bodyYaw(body, st)
  const yaw = turn.yaw
  root.position.set(
    st.x + Math.sin(st.yaw) * st.back,
    st.lift ?? 0,
    st.z + Math.cos(st.yaw) * st.back,
  )
  root.rotation.y = yaw + Math.PI
  for (const b of Object.values(bones)) b.quaternion.copy(b.userData.bind)
  root.updateMatrixWorld(true)
  const world = (v: THREE.Vector3) => v.applyQuaternion(root.quaternion).normalize()
  const t = performance.now() / 1000
  const still = Math.max(0, 1 - st.speed * 2)
  const breath = Math.sin(t * 1.6)
  const lean = dir(
    st.sideways * 0.25 * st.run + Math.sin(t * 0.45) * 0.035 * still,
    1,
    st.forward * 0.3 * st.run + breath * 0.045 * (0.4 + 0.6 * still),
  )
  aim(bones.Spine, bones.Spine1, world(lean))
  turnHead(bones, wrapAngle(st.yaw - yaw))
  poseLegs(bones, stepping(st, turn.rate, turn.phase), world)
  const rise = poseArms(bones, st, world, turn.sway, breath)
  holdCamcorder(body, st.hold, rise)
}
