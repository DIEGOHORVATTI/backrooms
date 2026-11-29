import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CELL, GRID } from '../config'
import type { Box, Collision } from './collision'
import type { Cell } from './office'
import type { PropSet } from './themes'

const OFFICE_ITEMS = { chair: 1.0, crt: 0.5, boxes: 0.85, cooler: 1.3, clothes: 0.45 }
const HOME_ITEMS = { armchair: 1.6, bed: 0.9, fridge: 1.7, lamp: 1.6, shelf: 1.95, tv: 0.55 }
type Item = keyof typeof OFFICE_ITEMS | keyof typeof HOME_ITEMS

const models = new Map<Item, THREE.Group>()

async function loadItem(loader: GLTFLoader, name: Item, folder: string, height: number) {
  const o = (await loader.loadAsync(`assets/${folder}/${name}.glb`)).scene
  const box = new THREE.Box3().setFromObject(o)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const s = height / size.y
  o.scale.setScalar(s)
  o.position.set(-center.x * s, -box.min.y * s, -center.z * s)
  o.traverse((m) => {
    m.castShadow = m.receiveShadow = (m as THREE.Mesh).isMesh === true
  })
  const wrap = new THREE.Group()
  wrap.add(o)
  models.set(name, wrap)
}

export async function loadProps() {
  const loader = new GLTFLoader()
  await Promise.all([
    ...Object.entries(OFFICE_ITEMS).map(([k, h]) => loadItem(loader, k as Item, 'props', h)),
    ...Object.entries(HOME_ITEMS).map(([k, h]) => loadItem(loader, k as Item, 'home', h)),
  ])
}

type Vignette =
  | 'chairs'
  | 'crts'
  | 'boxes'
  | 'cooler'
  | 'clothes'
  | 'row'
  | 'living'
  | 'bedroom'
  | 'fridge'
  | 'shelf'
  | 'tvset'

const OFFICE: [Vignette, number][] = [
  ['chairs', 2],
  ['crts', 2],
  ['boxes', 2],
  ['cooler', 1.5],
  ['clothes', 2],
  ['row', 1],
]
const HOME: [Vignette, number][] = [
  ['living', 2],
  ['bedroom', 2],
  ['fridge', 1.5],
  ['shelf', 2],
  ['tvset', 2],
  ['clothes', 1],
]
const STORAGE: [Vignette, number][] = [
  ['boxes', 4],
  ['crts', 2],
  ['row', 1],
  ['fridge', 1],
]
const SETS: Record<PropSet, [Vignette, number][]> = {
  office: OFFICE,
  home: HOME,
  mix: [...OFFICE, ...HOME],
  storage: STORAGE,
}
const MAX_VIGNETTES = 30

export type ScatterInput = {
  random: () => number
  set: PropSet
  skip: (cx: number, cz: number) => boolean
  wallsOf: (cx: number, cz: number) => readonly Cell[]
}

function weightedPick(random: () => number, set: [Vignette, number][]): Vignette {
  let t = random() * set.reduce((a, v) => a + v[1], 0)
  for (const [k, w] of set) if ((t -= w) <= 0) return k
  return 'clothes'
}

export function scatter(group: THREE.Group, input: ScatterInput) {
  const { random } = input
  const colliders: Box[] = []
  const cells: Cell[] = []
  for (let cz = 0; cz < GRID; cz++)
    for (let cx = 0; cx < GRID; cx++) if (!input.skip(cx, cz)) cells.push([cx, cz])
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  const put = (k: Item, x: number, y: number, z: number, yaw: number, half: number) => {
    const o = (models.get(k) as THREE.Group).clone()
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.name = k
    group.add(o)
    if (half) colliders.push([x - half, z - half, x + half, z + half])
  }
  for (const [cx, cz] of cells.slice(0, MAX_VIGNETTES)) {
    const walls = input.wallsOf(cx, cz)
    const side = walls.length ? walls[Math.floor(random() * walls.length)] : null
    let kind = weightedPick(random, SETS[input.set])
    if (!side && kind !== 'chairs') kind = 'clothes'
    const x0 = cx * CELL + CELL / 2
    const z0 = cz * CELL + CELL / 2
    const jitter = () => (random() - 0.5) * 1.4
    const byWall = (gap: number, along = 0): [number, number, number] => {
      const [sx, sz] = side ?? [0, 1]
      return [
        x0 + sx * (CELL / 2 - gap) + (sz !== 0 ? along : 0),
        z0 + sz * (CELL / 2 - gap) + (sx !== 0 ? along : 0),
        Math.atan2(-sx, -sz),
      ]
    }
    placeVignette(kind, { put, random, jitter, byWall, x0, z0 })
  }
  return colliders
}

type Placer = {
  put: (k: Item, x: number, y: number, z: number, yaw: number, half: number) => void
  random: () => number
  jitter: () => number
  byWall: (gap: number, along?: number) => [number, number, number]
  x0: number
  z0: number
}

function placeVignette(kind: Vignette, p: Placer) {
  const { put, random, jitter, byWall } = p
  const spread = (k: number) => (random() - 0.5) * k
  switch (kind) {
    case 'chairs': {
      const n = 1 + Math.floor(random() * 3)
      for (let i = 0; i < n; i++)
        put('chair', p.x0 + jitter(), 0, p.z0 + jitter(), random() * Math.PI * 2, 0.35)
      return
    }
    case 'crts': {
      const [x, z, yaw] = byWall(0.4, spread(1.2))
      const n = 2 + Math.floor(random() * 3)
      for (let i = 0; i < n; i++)
        put('crt', x + spread(0.1), i * 0.5, z + spread(0.1), yaw + spread(0.5), i ? 0 : 0.4)
      if (random() < 0.6) put('crt', x + 0.65, 0, z + 0.2, yaw + 0.4, 0.35)
      return
    }
    case 'boxes': {
      const [x, z, yaw] = byWall(0.6, spread(1.2))
      return put('boxes', x, 0, z, yaw, 0.6)
    }
    case 'cooler': {
      const [x, z, yaw] = byWall(0.3, spread(1.6))
      return put('cooler', x, 0, z, yaw, 0.25)
    }
    case 'clothes':
      return put('clothes', p.x0 + jitter(), 0, p.z0 + jitter(), random() * Math.PI * 2, 0)
    case 'row': {
      const item = random() < 0.5 ? 'chair' : 'cooler'
      for (let i = -2; i <= 2; i++) {
        const [x, z, yaw] = byWall(0.45, i * 0.62)
        put(item, x, 0, z, yaw, 0.28)
      }
      return
    }
    case 'living': {
      const [x, z, yaw] = byWall(1.0, spread(0.4))
      return put('armchair', x, 0, z, yaw, 0.8)
    }
    case 'bedroom': {
      const [x, z, yaw] = byWall(0.5, spread(0.4))
      put('bed', x, 0, z, yaw + Math.PI / 2, 0.5)
      if (random() < 0.6) {
        const [lx, lz] = byWall(0.3, 1.35)
        put('lamp', lx, 0, lz, yaw, 0.2)
      }
      return
    }
    case 'fridge': {
      const [x, z, yaw] = byWall(0.35, spread(1.6))
      return put('fridge', x, 0, z, yaw + spread(0.3), 0.35)
    }
    case 'shelf': {
      const [x, z, yaw] = byWall(0.5, spread(0.8))
      return put('shelf', x, 0, z, yaw, 0.6)
    }
    case 'tvset': {
      const [x, z, yaw] = byWall(0.3, spread(1.0))
      put('tv', x, 0, z, yaw, 0.45)
      put('crt', x, 0.55, z, yaw + spread(0.2), 0)
      if (random() < 0.5) {
        const [lx, lz] = byWall(0.3, 1.1)
        put('lamp', lx, 0, lz, yaw, 0.2)
      }
    }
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
