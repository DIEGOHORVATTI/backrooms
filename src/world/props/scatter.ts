import type * as THREE from 'three'
import { CELL, GRID } from '../../config'
import type { Box, Collision } from '../collision'
import type { Cell } from '../office'
import { type Item, instance } from './catalog'
import { type PropSet, SETS } from './sets'
import { type Placer, type Vignette, WALL_VIGNETTES, placeVignette } from './vignettes'

export type ScatterInput = {
  random: () => number
  set: PropSet
  skip: (cx: number, cz: number) => boolean
  wallsOf: (cx: number, cz: number) => readonly Cell[]
}

function weightedPick(random: () => number, mix: [Vignette, number][]): Vignette {
  let t = random() * mix.reduce((a, v) => a + v[1], 0)
  for (const [k, w] of mix) if ((t -= w) <= 0) return k
  return mix[0][0]
}

function shuffledCells(input: ScatterInput) {
  const cells: Cell[] = []
  for (let cz = 0; cz < GRID; cz++)
    for (let cx = 0; cx < GRID; cx++) if (!input.skip(cx, cz)) cells.push([cx, cz])
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(input.random() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return cells
}

export function scatter(group: THREE.Group, input: ScatterInput) {
  const { random } = input
  const mix = SETS[input.set]
  const colliders: Box[] = []
  const put = (k: Item, x: number, y: number, z: number, yaw: number, half: number) => {
    const o = instance(k)
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.name = k
    group.add(o)
    if (half) colliders.push([x - half, z - half, x + half, z + half])
  }
  for (const [cx, cz] of shuffledCells(input).slice(0, mix.max)) {
    const walls = input.wallsOf(cx, cz)
    const side = walls.length ? walls[Math.floor(random() * walls.length)] : null
    const kind = weightedPick(random, mix.vignettes)
    if (!side && WALL_VIGNETTES.has(kind)) continue
    const x0 = cx * CELL + CELL / 2
    const z0 = cz * CELL + CELL / 2
    const [sx, sz] = side ?? [0, 1]
    const placer: Placer = {
      put,
      random,
      x0,
      z0,
      jitter: () => (random() - 0.5) * 1.4,
      byWall: (gap, along = 0) => [
        x0 + sx * (CELL / 2 - gap) + (sz !== 0 ? along : 0),
        z0 + sz * (CELL / 2 - gap) + (sx !== 0 ? along : 0),
        Math.atan2(-sx, -sz),
      ],
    }
    placeVignette(kind, placer)
  }
  return colliders
}

export function addTown(group: THREE.Group, size: number, random: () => number) {
  const center = size / 2
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + random() * 0.3
    const r = size * (0.62 + random() * 0.12)
    const item: Item = i === 4 ? 'watertower' : i % 3 === 2 ? 'car' : 'house'
    const o = instance(item)
    o.position.set(center + Math.cos(a) * r, 0, center + Math.sin(a) * r)
    o.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + (random() - 0.5) * 0.6
    group.add(o)
  }
}

const CULL_EVERY = 0.3
const FOG_LIMIT = 24
let cullIn = 0

export function cullProps(
  group: THREE.Group,
  collision: Collision,
  x: number,
  z: number,
  dt: number,
) {
  if ((cullIn -= dt) > 0) return
  cullIn = CULL_EVERY
  for (const o of group.children) {
    const d = Math.hypot(o.position.x - x, o.position.z - z)
    o.visible = d < FOG_LIMIT && (d < 5 || collision.sees(x, z, o.position.x, o.position.z))
  }
}
