import * as THREE from 'three'
import { fixtureMaterials } from '../render/materials'

const wood = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.7 })
const brass = new THREE.MeshStandardMaterial({ color: 0xc9a85a, metalness: 0.9, roughness: 0.3 })

export function door() {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    g.add(m)
  }
  add(new THREE.BoxGeometry(0.95, 2.1, 0.05), wood, 0, 1.05, 0)
  for (const sx of [-0.52, 0.52])
    add(new THREE.BoxGeometry(0.09, 2.2, 0.14), fixtureMaterials.frame, sx, 1.1, 0)
  add(new THREE.BoxGeometry(1.13, 0.09, 0.14), fixtureMaterials.frame, 0, 2.2, 0)
  add(new THREE.SphereGeometry(0.035, 8, 6), brass, 0.36, 1.0, 0.05)
  return g
}

export function radio() {
  return new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.5 }),
  )
}
