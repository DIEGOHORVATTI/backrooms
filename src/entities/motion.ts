import type * as THREE from 'three'
import type { Animator } from './types'

export type Motion = { lift: number; bob: number; rate: number; sway: number; flutter: number }

export const MOTIONS = {
  hover: { lift: 0.7, bob: 0.15, rate: 2.2, sway: 0.08, flutter: 0.18 },
  crawl: { lift: 0, bob: 0.03, rate: 7, sway: 0.05, flutter: 0 },
  float: { lift: 0, bob: 0.06, rate: 1.3, sway: 0.05, flutter: 0 },
} satisfies Record<string, Motion>

export function driftAnimator(inner: THREE.Object3D, motion: Motion, facing: number): Animator {
  const baseY = inner.position.y + motion.lift
  const baseX = inner.scale.x
  let t = Math.random() * 9
  let pace = 1
  return {
    play: () => {},
    setSpeed: (k) => {
      pace = k
    },
    facing: () => facing,
    update: (dt) => {
      t += dt * pace
      inner.position.y = baseY + motion.bob * Math.sin(t * motion.rate)
      inner.rotation.z = motion.sway * Math.sin(t * motion.rate * 0.5)
      if (motion.flutter) inner.scale.x = baseX * (1 - motion.flutter * Math.abs(Math.sin(t * 14)))
    },
  }
}
