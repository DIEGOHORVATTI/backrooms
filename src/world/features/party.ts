import * as THREE from 'three'
import { CEILING, CELL, MAP_SIZE } from '../../config'
import { type Feature, type Site, pickCells } from './types'

const COLORS = [0xe8344e, 0x2f7de1, 0xf2c230, 0x3cbf6a, 0xb04fd6, 0xff8a2a]
const CONFETTI = 7000
const string = new THREE.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.6 })
const balloonGeo = new THREE.SphereGeometry(0.2, 14, 10)
balloonGeo.scale(1, 1.22, 1)

function balloon(random: () => number) {
  const g = new THREE.Group()
  const color = COLORS[Math.floor(random() * COLORS.length)]
  const body = new THREE.Mesh(
    balloonGeo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.05 }),
  )
  const length = 0.6 + random() * 0.9
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -0.24, 0),
      new THREE.Vector3(0, -0.24 - length, 0),
    ]),
    string,
  )
  g.add(body, line)
  return g
}

function confetti(random: () => number) {
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.09, 0.05),
    new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }),
    CONFETTI,
  )
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const color = new THREE.Color()
  for (let i = 0; i < CONFETTI; i++) {
    q.setFromEuler(euler.set(-Math.PI / 2, 0, random() * Math.PI))
    m.compose(
      new THREE.Vector3(random() * MAP_SIZE, 0.004, random() * MAP_SIZE),
      q,
      new THREE.Vector3(1, 1, 1),
    )
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, color.setHex(COLORS[i % COLORS.length]))
  }
  return mesh
}

export function party(site: Site): Feature {
  const group = new THREE.Group()
  group.add(confetti(site.random))
  const cells = pickCells(site, () => true, 48)
  const balloons: THREE.Group[] = []
  for (const [cx, cz] of cells) {
    const count = 2 + Math.floor(site.random() * 4)
    for (let i = 0; i < count; i++) {
      const b = balloon(site.random)
      b.position.set(
        cx * CELL + 0.6 + site.random() * (CELL - 1.2),
        CEILING - 0.25 - site.random() * 0.1,
        cz * CELL + 0.6 + site.random() * (CELL - 1.2),
      )
      b.userData.phase = site.random() * Math.PI * 2
      balloons.push(b)
      group.add(b)
    }
  }
  let t = 0
  return {
    group,
    holes: [],
    colliders: [],
    cells: [],
    tick: (dt) => {
      t += dt
      for (const b of balloons) {
        const p = b.userData.phase
        b.rotation.z = Math.sin(t * 0.7 + p) * 0.06
        b.rotation.x = Math.cos(t * 0.5 + p) * 0.05
      }
    },
    leave: () => {},
  }
}
