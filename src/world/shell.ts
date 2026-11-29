import * as THREE from 'three'
import { CEILING, CELL, WALL_THICKNESS } from '../config'
import { fixtureMaterials, hillMaterial, type SurfaceSet, water } from '../render/materials'
import { at, atFacingDown, atTurned, instancedChunks } from './instancing'
import type { Fixture } from './lights'
import type { WallSegment } from './walls'

export function addWalls(group: THREE.Group, surfaces: SurfaceSet, segs: WallSegment[]) {
  const wall = new THREE.BoxGeometry(CELL + WALL_THICKNESS, CEILING, WALL_THICKNESS)
  const base = new THREE.BoxGeometry(CELL + WALL_THICKNESS + 0.02, 0.12, WALL_THICKNESS + 0.03)
  instancedChunks(
    group,
    wall,
    surfaces.wall,
    segs,
    (m, i, [x, z, v]) => atTurned(m, i, x, CEILING / 2, z, v),
    {
      cast: true,
      receive: true,
    },
  )
  instancedChunks(
    group,
    base,
    surfaces.base,
    segs,
    (m, i, [x, z, v]) => atTurned(m, i, x, 0.06, z, v),
    {
      receive: true,
    },
  )
}

export function addPillars(group: THREE.Group, surfaces: SurfaceSet, pillars: [number, number][]) {
  const geo = new THREE.BoxGeometry(0.55, CEILING, 0.55)
  instancedChunks(
    group,
    geo,
    surfaces.wall,
    pillars,
    (m, i, [x, z]) => at(m, i, x, CEILING / 2, z),
    {
      cast: true,
      receive: true,
    },
  )
}

export function addFloorAndCeiling(
  group: THREE.Group,
  surfaces: SurfaceSet,
  w: number,
  d: number,
  ground: { water: boolean; outdoor: boolean },
) {
  const plane = (material: THREE.Material, y: number, tilt: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material)
    mesh.rotation.x = tilt
    mesh.position.set(w / 2, y, d / 2)
    group.add(mesh)
    return mesh
  }
  plane(surfaces.floor, 0, -Math.PI / 2).receiveShadow = true
  if (!ground.outdoor) plane(surfaces.ceil, CEILING, Math.PI / 2)
  if (ground.water) plane(water, 0.14, -Math.PI / 2)
}

export type FixtureStyle = 'troffer' | 'bulb'

export function addFixtures(
  group: THREE.Group,
  fixtures: Fixture[],
  light: number,
  style: FixtureStyle = 'troffer',
) {
  const items = fixtures.map((f) => [f.x, f.z, f] as const)
  const lit = new THREE.Color(light).multiplyScalar(3)
  const dead = new THREE.Color(0.25, 0.24, 0.2)
  const bulb = style === 'bulb'
  instancedChunks(
    group,
    bulb ? new THREE.SphereGeometry(0.11, 12, 8) : new THREE.BoxGeometry(1.2, 0.04, 0.6),
    fixtureMaterials.lamp,
    items,
    (m, i, [x, z, f]) => {
      at(m, i, x, bulb ? CEILING - 0.45 : CEILING - 0.03, z)
      m.setColorAt(i, f.on ? lit : dead)
    },
  )
  instancedChunks(
    group,
    bulb
      ? new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4)
      : new THREE.BoxGeometry(1.32, 0.03, 0.72),
    fixtureMaterials.frame,
    items,
    (m, i, [x, z]) => at(m, i, x, bulb ? CEILING - 0.17 : CEILING - 0.012, z),
  )
  const glowing = items.filter(([, , f]) => f.on)
  instancedChunks(
    group,
    bulb ? new THREE.PlaneGeometry(1.6, 1.6) : new THREE.PlaneGeometry(2.6, 2.0),
    fixtureMaterials.glow,
    glowing,
    (m, i, [x, z]) => atFacingDown(m, i, x, CEILING - 0.06, z),
  )
}

export function addHills(group: THREE.Group, size: number, random: () => number) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(size * 2.2, 48), hillMaterial)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(size / 2, -0.03, size / 2)
  group.add(ground)
  const geo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + random() * 0.2
    const r = size * (0.85 + random() * 0.35)
    const hill = new THREE.Mesh(geo, hillMaterial)
    hill.position.set(size / 2 + Math.cos(a) * r, -1, size / 2 + Math.sin(a) * r)
    hill.scale.set(10 + random() * 14, 5 + random() * 9, 10 + random() * 14)
    group.add(hill)
  }
}
