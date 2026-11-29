import * as THREE from 'three'
import { ding, doorSlide, spot } from '../../audio/sfx'
import { CELL } from '../../config'
import { wallsAround } from '../office'
import { type Feature, type Site, pickCells } from './types'

const steel = new THREE.MeshStandardMaterial({ color: 0x8d8f91, roughness: 0.35, metalness: 0.85 })
const brass = new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.35, metalness: 0.9 })
const cab = new THREE.MeshBasicMaterial({ color: 0x0d0907 })
const REACH = 3.2
const OPEN_SECONDS = 3.5
const DOOR_W = 0.62
const DOOR_H = 2.15

function floorDial() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 64
  const x = c.getContext('2d') as CanvasRenderingContext2D
  x.fillStyle = '#120a04'
  x.fillRect(0, 0, 128, 64)
  x.fillStyle = '#ffb347'
  x.font = 'bold 40px "Courier New", monospace'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(`▼ ${Math.floor(Math.random() * 9) + 1}`, 64, 34)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false })
}

function build() {
  const g = new THREE.Group()
  const box = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  box(DOOR_W * 2, DOOR_H, 0.02, cab, 0, DOOR_H / 2, 0.01)
  for (const sx of [-1, 1])
    box(0.1, DOOR_H + 0.12, 0.1, brass, sx * (DOOR_W + 0.05), (DOOR_H + 0.12) / 2, 0.05)
  box(DOOR_W * 2 + 0.2, 0.12, 0.1, brass, 0, DOOR_H + 0.06, 0.05)
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), floorDial())
  dial.position.set(0, DOOR_H + 0.28, 0.03)
  g.add(dial)
  box(0.08, 0.18, 0.03, brass, DOOR_W + 0.28, 1.15, 0.02)
  const doors = [-1, 1].map((sx) =>
    box(DOOR_W, DOOR_H, 0.05, steel, (sx * DOOR_W) / 2, DOOR_H / 2, 0.06),
  )
  return { g, doors }
}

export function elevators(site: Site): Feature {
  const group = new THREE.Group()
  const cells = pickCells(site, (cx, cz) => wallsAround(site.plan, cx, cz).length > 0, 3)
  const lifts = cells.map(([cx, cz]) => {
    const walls = wallsAround(site.plan, cx, cz)
    const [sx, sz] = walls[Math.floor(site.random() * walls.length)]
    const x = cx * CELL + CELL / 2 + sx * (CELL / 2 - 0.08)
    const z = cz * CELL + CELL / 2 + sz * (CELL / 2 - 0.08)
    const { g, doors } = build()
    g.position.set(x, 0, z)
    g.rotation.y = Math.atan2(-sx, -sz)
    group.add(g)
    return {
      x,
      z,
      doors,
      open: 0,
      timer: 0,
      cooldown: 2 + site.random() * 4,
      sound: spot(x, z, 1.2),
    }
  })
  const tick = (dt: number, px: number, pz: number) => {
    for (const lift of lifts) {
      lift.cooldown -= dt
      const near = Math.hypot(lift.x - px, lift.z - pz) < REACH
      if (near && lift.timer <= 0 && lift.cooldown <= 0) {
        lift.timer = OPEN_SECONDS
        lift.cooldown = 12
        ding(lift.sound)
        doorSlide(lift.sound)
      }
      if (lift.timer > 0 && (lift.timer -= dt) <= 0) doorSlide(lift.sound)
      const target = lift.timer > 0 ? 1 : 0
      lift.open += (target - lift.open) * Math.min(1, dt * 2.2)
      lift.doors.forEach((d, i) => {
        d.position.x = (i ? 1 : -1) * (DOOR_W / 2 + lift.open * (DOOR_W - 0.04))
      })
    }
  }
  return { group, holes: [], colliders: [], cells, tick, leave: () => {} }
}
