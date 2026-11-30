import * as THREE from 'three'
import { CELL } from '../config'

const CHUNK = 4 * CELL

type Placed = readonly [x: number, z: number, ...rest: unknown[]]

export function instancedChunks<T extends Placed>(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  items: readonly T[],
  place: (mesh: THREE.InstancedMesh, i: number, item: T) => void,
  shadows: { cast?: boolean; receive?: boolean } = {},
) {
  const chunks = new Map<string, T[]>()
  for (const it of items) {
    const key = `${Math.floor(it[0] / CHUNK)},${Math.floor(it[1] / CHUNK)}`
    const list = chunks.get(key) ?? []
    list.push(it)
    chunks.set(key, list)
  }
  for (const list of chunks.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length)
    list.forEach((it, i) => place(mesh, i, it))
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    mesh.castShadow = !!shadows.cast
    mesh.receiveShadow = !!shadows.receive
    parent.add(mesh)
  }
}

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const ONE = new THREE.Vector3(1, 1, 1)
const UP = new THREE.Vector3(0, 1, 0)
const DOWN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)

export const at = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number) =>
  mesh.setMatrixAt(i, m4.makeTranslation(x, y, z))

export const atTurned = (
  mesh: THREE.InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  quarter: boolean,
) =>
  mesh.setMatrixAt(
    i,
    m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(UP, quarter ? Math.PI / 2 : 0), ONE),
  )

export const atFacingDown = (
  mesh: THREE.InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), DOWN, ONE))
