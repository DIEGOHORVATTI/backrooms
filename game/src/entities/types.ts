import type * as THREE from 'three'
import type { EntityKind } from '../game/levels'

export type Clip = 'idle' | 'walk' | 'run' | 'attack'

export type Animator = {
  play: (clip: Clip) => void
  update: (dt: number) => void
  setSpeed: (k: number) => void
  facing: () => number
}

export type KindConfig = {
  height: number
  creep: number
  leave: number
  chase: number
  chaseChance: number
  rest: [number, number]
  animSpeed: number
  step: { freq: number; volume: number } | null
}

export type EntityState = 'hidden' | 'stalk' | 'leave' | 'chase'

export type Entity = {
  kind: EntityKind
  cfg: KindConfig
  obj: THREE.Group
  inner: THREE.Object3D
  anim: Animator
  x: number
  z: number
  state: EntityState
  timer: number
  path: [number, number][]
  seenFor: number
  lostFor: number
  repathIn: number
  stepIn: number
  lastSeen: [number, number]
  peek: { x: number; z: number } | null
  lurking: boolean
  sound: PannerNode | null
  skipped: number
  clip: Clip
  pace: number
}

export function blankEntity(
  kind: EntityKind,
  cfg: KindConfig,
  obj: THREE.Group,
  inner: THREE.Object3D,
  anim: Animator,
): Entity {
  return {
    kind,
    cfg,
    obj,
    inner,
    anim,
    x: 0,
    z: 0,
    state: 'hidden',
    timer: 0,
    path: [],
    seenFor: 0,
    lostFor: 0,
    repathIn: 0,
    stepIn: 0,
    lastSeen: [0, 0],
    peek: null,
    lurking: false,
    sound: null,
    skipped: 0,
    clip: 'idle',
    pace: 0,
  }
}
