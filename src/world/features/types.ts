import type * as THREE from 'three'
import type { SurfaceSet } from '../../render/materials'
import type { Box } from '../collision'
import type { Cell, Plan } from '../office'

export type Hole = { x: number; z: number; size: number }

export type Site = {
  plan: Plan
  random: () => number
  surfaces: SurfaceSet
  free: (cx: number, cz: number) => boolean
}

export type Feature = {
  group: THREE.Group
  holes: Hole[]
  colliders: Box[]
  cells: Cell[]
  tick: (dt: number, px: number, pz: number) => void
  leave: () => void
}

export const pickCells = (site: Site, fits: (cx: number, cz: number) => boolean, count: number) => {
  const found: Cell[] = []
  for (let cz = 0; cz < site.plan.h; cz++)
    for (let cx = 0; cx < site.plan.w; cx++)
      if (site.free(cx, cz) && fits(cx, cz)) found.push([cx, cz])
  for (let i = found.length - 1; i > 0; i--) {
    const j = Math.floor(site.random() * (i + 1))
    ;[found[i], found[j]] = [found[j], found[i]]
  }
  return found.slice(0, count)
}
