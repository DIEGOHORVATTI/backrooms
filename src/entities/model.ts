import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { EntityKind } from '../game/levels'
import { KINDS } from './kinds'
import { type Motion, driftAnimator } from './motion'
import { type Animator, type Clip, blankEntity } from './types'

const CLIP_NAMES: [Clip, RegExp][] = [
  ['walk', /walk/i],
  ['run', /run|chase|sprint/i],
  ['idle', /idle|stand|breath/i],
  ['attack', /attack/i],
]
const FADE = 0.3

export function fitToHeight(gltf: GLTF, height: number) {
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) o.skeleton.update()
  })
  const box = new THREE.Box3().setFromObject(gltf.scene, true)
  return { scale: height / box.getSize(new THREE.Vector3()).y, floor: box.min.y }
}

function hipBone(root: THREE.Object3D) {
  let hip: THREE.Object3D | null = null
  root.traverse((o) => {
    if (!hip && o instanceof THREE.Bone && /^(spine|hips?|pelvis|body)/i.test(o.name)) hip = o
  })
  return hip as THREE.Object3D | null
}

function clipYaw(root: THREE.Object3D, hip: THREE.Object3D | null, clip: THREE.AnimationClip) {
  const mixer = new THREE.AnimationMixer(root)
  const action = mixer.clipAction(clip)
  action.play()
  mixer.setTime(0)
  root.updateMatrixWorld(true)
  const q = hip ? hip.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion()
  action.stop()
  mixer.uncacheRoot(root)
  return q
}

function facingPerClip(
  root: THREE.Object3D,
  clips: Map<Clip, THREE.AnimationAction>,
  baseYaw: number,
) {
  const hip = hipBone(root)
  const idle = (clips.get('idle') as THREE.AnimationAction).getClip()
  const ref = clipYaw(root, hip, idle)
  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
  const flatness = (v: THREE.Vector3) => Math.abs(v.clone().applyQuaternion(ref).y)
  const axis = axes.reduce((a, b) => (flatness(b) < flatness(a) ? b : a))
  const heading = (q: THREE.Quaternion) => {
    const v = axis.clone().applyQuaternion(q)
    return Math.atan2(v.x, v.z)
  }
  const refHeading = heading(ref)
  const yaw = new Map<THREE.AnimationAction, number>()
  for (const a of new Set(clips.values()))
    yaw.set(a, baseYaw + refHeading - heading(clipYaw(root, hip, a.getClip())))
  return yaw
}

function animator(
  root: THREE.Object3D,
  animations: THREE.AnimationClip[],
  baseYaw: number,
): Animator {
  const mixer = new THREE.AnimationMixer(root)
  const clips = new Map<Clip, THREE.AnimationAction>()
  for (const [name, re] of CLIP_NAMES) {
    const c = animations.find((a) => re.test(a.name))
    if (c) clips.set(name, mixer.clipAction(c))
  }
  const fallback = clips.get('walk') ?? clips.get('idle') ?? mixer.clipAction(animations[0])
  for (const c of ['walk', 'run', 'idle'] as const)
    if (!clips.has(c)) clips.set(c, clips.get('walk') ?? fallback)
  const attack = clips.get('attack')
  if (attack) {
    attack.setLoop(THREE.LoopOnce, 1)
    attack.clampWhenFinished = true
  }
  const yaw = facingPerClip(root, clips, baseYaw)
  const stillWhenIdle = !animations.some((a) => /idle|stand|breath/i.test(a.name))
  let current: THREE.AnimationAction | null = null
  let wanted: Clip = 'idle'
  let facing = 0
  const play = (clip: Clip) => {
    wanted = clip
    const next = clips.get(clip) ?? clips.get('run')
    if (!next || next === current) return
    next.reset().fadeIn(FADE).play()
    current?.fadeOut(FADE)
    current = next
    facing = yaw.get(next) ?? facing
  }
  play('idle')
  return {
    play,
    update: (dt) => mixer.update(dt),
    setSpeed: (k) => {
      if (current) current.timeScale = stillWhenIdle && wanted === 'idle' ? 0 : k
    },
    facing: () => facing,
  }
}

export function makeModelEntity(kind: EntityKind, gltf: GLTF, baseYaw: number, motion: Motion) {
  const cfg = KINDS[kind]
  const fit = fitToHeight(gltf, cfg.height)
  const inner = SkeletonUtils.clone(gltf.scene)
  inner.scale.setScalar(fit.scale)
  inner.position.y = -fit.floor * fit.scale
  inner.traverse((o) => {
    o.castShadow = true
    o.frustumCulled = false
  })
  const obj = new THREE.Group()
  obj.add(inner)
  obj.visible = false
  const anim = gltf.animations.length
    ? animator(inner, gltf.animations, baseYaw)
    : driftAnimator(inner, motion, baseYaw)
  inner.rotation.y = anim.facing()
  return blankEntity(kind, cfg, obj, inner, anim)
}
