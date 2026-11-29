import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { gltfLoader } from '../../render/gltf'
import * as THREE from 'three'
import { blackWindow, exitSign, puddle } from '../decor'

type Spec = { folder: 'props' | 'home'; height: number; yaw?: number }

const CATALOG = {
  chair: { folder: 'props', height: 1.0 },
  crt: { folder: 'props', height: 0.5 },
  boxes: { folder: 'props', height: 0.85 },
  cooler: { folder: 'props', height: 1.3 },
  clothes: { folder: 'props', height: 0.45 },
  armchair: { folder: 'home', height: 1.6 },
  bed: { folder: 'home', height: 0.9 },
  fridge: { folder: 'home', height: 1.7 },
  lamp: { folder: 'home', height: 1.6 },
  shelf: { folder: 'home', height: 1.95 },
  tv: { folder: 'home', height: 0.55 },
  vending: { folder: 'home', height: 1.8 },
  sofa: { folder: 'home', height: 0.9, yaw: Math.PI / 2 },
  cabinet: { folder: 'home', height: 2.0 },
  rack: { folder: 'home', height: 2.0 },
  house: { folder: 'home', height: 4.5 },
  car: { folder: 'home', height: 1.5 },
  portrait: { folder: 'home', height: 0.6 },
  frame: { folder: 'home', height: 0.55, yaw: -Math.PI / 2 },
  chandelier: { folder: 'home', height: 1.0 },
  sconce: { folder: 'home', height: 0.45, yaw: Math.PI / 2 },
  watertower: { folder: 'home', height: 7 },
} satisfies Record<string, Spec>

const BUILT = { window: blackWindow, exit: exitSign, puddle }

export type Item = keyof typeof CATALOG | keyof typeof BUILT

const models = new Map<Item, THREE.Group>()

async function load(loader: GLTFLoader, name: Item, spec: Spec) {
  const o = (await loader.loadAsync(`assets/${spec.folder}/${name}.glb`)).scene
  const box = new THREE.Box3().setFromObject(o)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const s = spec.height / size.y
  o.scale.setScalar(s)
  o.position.set(-center.x * s, -box.min.y * s, -center.z * s)
  o.traverse((m) => {
    m.castShadow = m.receiveShadow = (m as THREE.Mesh).isMesh === true
  })
  const turn = new THREE.Group()
  turn.rotation.y = spec.yaw ?? 0
  turn.add(o)
  const wrap = new THREE.Group()
  wrap.add(turn)
  models.set(name, wrap)
}

export async function loadProps() {
  const loader = gltfLoader()
  await Promise.all(Object.entries(CATALOG).map(([k, spec]) => load(loader, k as Item, spec)))
}

export function instance(name: Item) {
  if (name in BUILT) return BUILT[name as keyof typeof BUILT]()
  return (models.get(name) as THREE.Group).clone()
}
