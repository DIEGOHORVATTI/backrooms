import * as THREE from 'three'
import { CELL } from '../../config'
import { wallsAround } from '../office'
import { type Feature, type Site, pickCells } from './types'

const SIZE = 2.0
const DEPTH = 3.2
const STEPS = 6
const STEP = 0.3

const abyss = new THREE.MeshBasicMaterial({ color: 0x06222a })

function pit(site: Site) {
  const g = new THREE.Group()
  const half = SIZE / 2
  for (const [x, z, yaw] of [
    [0, -half, 0],
    [0, half, Math.PI],
    [-half, 0, Math.PI / 2],
    [half, 0, -Math.PI / 2],
  ]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, DEPTH), site.surfaces.wall)
    side.position.set(x, -DEPTH / 2, z)
    side.rotation.y = yaw
    g.add(side)
  }
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), abyss)
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = -DEPTH
  g.add(bottom)
  for (let i = 0; i < STEPS; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.8, STEP, STEP), site.surfaces.wall)
    step.position.set(half - 0.4, -STEP * (i + 0.5), -half + STEP * (i + 0.5))
    g.add(step)
  }
  return g
}

export function pits(site: Site): Feature {
  const group = new THREE.Group()
  const cells = pickCells(site, (cx, cz) => wallsAround(site.plan, cx, cz).length >= 3, 3)
  const holes = cells.map(([cx, cz]) => ({
    x: cx * CELL + CELL / 2,
    z: cz * CELL + CELL / 2,
    size: SIZE,
  }))
  for (const h of holes) {
    const p = pit(site)
    p.position.set(h.x, 0, h.z)
    p.rotation.y = Math.floor(site.random() * 4) * (Math.PI / 2)
    group.add(p)
  }
  const colliders = holes.map(
    (h) => [h.x - SIZE / 2, h.z - SIZE / 2, h.x + SIZE / 2, h.z + SIZE / 2] as const,
  )
  return { group, holes, colliders, cells, tick: () => {}, leave: () => {} }
}
