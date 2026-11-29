import * as THREE from 'three'
import { loopAt } from '../../audio/audio'
import { spot, zap } from '../../audio/sfx'
import { CELL } from '../../config'
import { glow } from '../../render/textures'
import { wallsAround } from '../office'
import { type Feature, type Site, pickCells } from './types'

const SPARKS = 6
const body = new THREE.MeshStandardMaterial({ color: 0x3c4a3a, roughness: 0.6, metalness: 0.6 })
const fins = new THREE.MeshStandardMaterial({ color: 0x232823, roughness: 0.5, metalness: 0.7 })

function stripes() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 32
  const x = c.getContext('2d') as CanvasRenderingContext2D
  x.fillStyle = '#e8c018'
  x.fillRect(0, 0, 128, 32)
  x.fillStyle = '#111'
  for (let i = -2; i < 10; i++) {
    x.beginPath()
    x.moveTo(i * 16, 32)
    x.lineTo(i * 16 + 8, 32)
    x.lineTo(i * 16 + 24, 0)
    x.lineTo(i * 16 + 16, 0)
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })
}

function generator(warning: THREE.Material, sparkMaterial: THREE.SpriteMaterial) {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    g.add(mesh)
    return mesh
  }
  add(new THREE.BoxGeometry(1.0, 1.5, 0.8), body, 0, 0.75, 0)
  add(new THREE.BoxGeometry(1.02, 0.14, 0.82), warning, 0, 0.2, 0)
  for (let i = 0; i < 5; i++)
    add(new THREE.BoxGeometry(0.06, 0.9, 0.9), fins, -0.36 + i * 0.18, 0.95, 0)
  add(
    new THREE.SphereGeometry(0.04, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }),
    0.35,
    1.35,
    0.41,
  )
  const flashes = Array.from({ length: SPARKS }, () => {
    const s = new THREE.Sprite(sparkMaterial.clone())
    s.visible = false
    g.add(s)
    return s
  })
  return { g, flashes }
}

export function sparks(site: Site): Feature {
  const group = new THREE.Group()
  const warning = stripes()
  const sparkMaterial = new THREE.SpriteMaterial({
    map: glow(),
    color: 0x9fd4ff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const cells = pickCells(site, (cx, cz) => wallsAround(site.plan, cx, cz).length <= 2, 6)
  const units = cells.map(([cx, cz]) => {
    const unit = generator(warning, sparkMaterial)
    unit.g.position.set(cx * CELL + CELL / 2, 0, cz * CELL + CELL / 2)
    unit.g.rotation.y = Math.floor(site.random() * 4) * (Math.PI / 2)
    group.add(unit.g)
    return { ...unit, next: 1 + site.random() * 6, burst: 0 }
  })
  const stops = units.slice(0, 3).map((u) => loopAt(u.g.position.x, u.g.position.z, 120, 2, 0.25))
  return {
    group,
    holes: [],
    colliders: units.map(({ g }) => [
      g.position.x - 0.65,
      g.position.z - 0.65,
      g.position.x + 0.65,
      g.position.z + 0.65,
    ]),
    cells,
    tick: (dt) => {
      for (const u of units) {
        u.next -= dt
        if (u.next <= 0) {
          u.next = 2 + Math.random() * 7
          u.burst = 0.35
          zap(spot(u.g.position.x, u.g.position.z, 1.3, 2.4))
        }
        u.burst = Math.max(0, u.burst - dt)
        for (const s of u.flashes) {
          s.visible = u.burst > 0 && Math.random() < 0.7
          if (!s.visible) continue
          s.position.set((Math.random() - 0.5) * 0.9, 1.2 + Math.random() * 0.5, 0.45)
          s.scale.setScalar(0.1 + Math.random() * 0.35)
        }
      }
    },
    leave: () => {
      for (const stop of stops) stop()
    },
  }
}
