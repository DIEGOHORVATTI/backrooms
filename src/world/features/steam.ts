import * as THREE from 'three'
import { loopAt } from '../../audio/audio'
import { CELL } from '../../config'
import { glow } from '../../render/textures'
import { wallsAround } from '../office'
import { type Feature, type Site, pickCells } from './types'

const PUFFS = 10
const RISE = 2.4
const metal = new THREE.MeshStandardMaterial({ color: 0x2c2e30, roughness: 0.5, metalness: 0.8 })

function vent(x: number, z: number) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.6), metal)
  grate.position.y = 0.02
  g.add(grate)
  const material = new THREE.SpriteMaterial({
    map: glow(),
    color: 0xc9ccd0,
    transparent: true,
    depthWrite: false,
  })
  const puffs = Array.from({ length: PUFFS }, (_, i) => {
    const s = new THREE.Sprite(material.clone())
    s.userData.phase = i / PUFFS
    g.add(s)
    return s
  })
  return { g, puffs }
}

export function steam(site: Site): Feature {
  const group = new THREE.Group()
  const cells = pickCells(site, (cx, cz) => wallsAround(site.plan, cx, cz).length >= 2, 5)
  const vents = cells.map(([cx, cz]) => vent(cx * CELL + CELL / 2, cz * CELL + CELL / 2))
  for (const v of vents) group.add(v.g)
  const stops = vents
    .slice(0, 3)
    .map((v) => loopAt(v.g.position.x, v.g.position.z, 5200, 0.7, 0.35))
  let t = 0
  return {
    group,
    holes: [],
    colliders: [],
    cells,
    tick: (dt) => {
      t += dt
      for (const v of vents)
        for (const s of v.puffs) {
          const k = (t * 0.45 + s.userData.phase) % 1
          s.position.set(Math.sin(k * 7 + s.userData.phase * 20) * 0.15 * k, k * RISE, 0)
          s.scale.setScalar(0.3 + k * 1.4)
          ;(s.material as THREE.SpriteMaterial).opacity = 0.5 * (1 - k) * Math.min(1, k * 6)
        }
    },
    leave: () => {
      for (const stop of stops) stop()
    },
  }
}
