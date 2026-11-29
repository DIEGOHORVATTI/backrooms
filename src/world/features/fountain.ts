import * as THREE from 'three'
import { loopAt } from '../../audio/audio'
import { CELL } from '../../config'
import { water } from '../../render/materials'
import { wallsAround } from '../office'
import { type Feature, type Site, pickCells } from './types'

const stone = new THREE.MeshStandardMaterial({ color: 0xb7b2a6, roughness: 0.85 })
const curtain = new THREE.MeshStandardMaterial({
  color: 0xcfeef2,
  transparent: true,
  opacity: 0.28,
  roughness: 0.05,
  side: THREE.DoubleSide,
  depthWrite: false,
})

const ring = (points: [number, number][]) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    28,
  )

function build() {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, y = 0) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.y = y
    g.add(mesh)
    return mesh
  }
  add(
    ring([
      [0, 0],
      [1.2, 0],
      [1.25, 0.45],
      [1.1, 0.48],
      [1.05, 0.12],
      [0, 0.12],
    ]),
    stone,
  )
  const pool = add(new THREE.CircleGeometry(1.06, 28), water, 0.36)
  pool.rotation.x = -Math.PI / 2
  add(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 12), stone, 0.6)
  add(
    ring([
      [0, 1.2],
      [0.45, 1.25],
      [0.5, 1.4],
      [0.42, 1.38],
      [0, 1.3],
    ]),
    stone,
  )
  const fall = add(new THREE.CylinderGeometry(0.47, 0.75, 0.95, 24, 1, true), curtain, 0.88)
  return { g, fall }
}

export function fountain(site: Site): Feature {
  const group = new THREE.Group()
  const center = (site.plan.w - 1) / 2
  const cells = pickCells(site, (cx, cz) => wallsAround(site.plan, cx, cz).length <= 1, 999)
    .toSorted(
      (a, b) => Math.hypot(a[0] - center, a[1] - center) - Math.hypot(b[0] - center, b[1] - center),
    )
    .slice(0, 1)
  if (!cells.length)
    return { group, holes: [], colliders: [], cells, tick: () => {}, leave: () => {} }
  const [cx, cz] = cells[0]
  const x = cx * CELL + CELL / 2
  const z = cz * CELL + CELL / 2
  const { g, fall } = build()
  g.position.set(x, 0, z)
  group.add(g)
  const stop = loopAt(x, z, 1400, 0.9, 0.5)
  let t = 0
  return {
    group,
    holes: [],
    colliders: [[x - 1.25, z - 1.25, x + 1.25, z + 1.25]],
    cells,
    tick: (dt) => {
      t += dt
      fall.scale.set(1 + Math.sin(t * 9) * 0.015, 1, 1 + Math.cos(t * 11) * 0.015)
    },
    leave: stop,
  }
}
