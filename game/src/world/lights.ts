import * as THREE from 'three'
import { CEILING } from '../config'
import { IS_TOUCH, POOLED_LIGHTS, SHADOWS } from '../device'
import { scene } from '../render/renderer'
import type { Theme } from './themes'

export type Fixture = {
  x: number
  z: number
  on: boolean
  flicker: boolean
  burstUntil?: number
  nextBurst?: number
}

const SPOT_POWER = 9
const POINT_POWER = 7

const ambient = new THREE.HemisphereLight(0xfff1c2, 0x5a4c22, 0.22)
scene.add(ambient)

function shadowSpot() {
  const spot = new THREE.SpotLight(0xfff0cf, SPOT_POWER, 12, 1.25, 0.5, 1.5)
  const size = IS_TOUCH ? 512 : 1024
  spot.castShadow = SHADOWS
  spot.shadow.mapSize.set(size, size)
  spot.shadow.camera.near = 0.2
  spot.shadow.camera.far = 12
  spot.shadow.bias = -0.002
  spot.shadow.normalBias = 0.02
  scene.add(spot, spot.target)
  return spot
}

type Pooled = { light: THREE.SpotLight | THREE.PointLight; fixture: Fixture | null }

const pool: Pooled[] = [{ light: shadowSpot(), fixture: null }]
for (let i = 1; i < POOLED_LIGHTS; i++) {
  const light = new THREE.PointLight(0xfff0cf, POINT_POWER, 10, 1.5)
  scene.add(light)
  pool.push({ light, fixture: null })
}

const sun = new THREE.DirectionalLight(0xfff4dc, 0)
sun.position.set(-30, 60, -10)
scene.add(sun)

let ambientLevel = 0.22

export function lightTheme(theme: Theme) {
  sun.intensity = theme.outdoor ? 1.6 : 0
  ambient.color.set(theme.sky)
  ambient.groundColor.set(theme.ground)
  ambientLevel = theme.ambient
  for (const p of pool) p.light.color.set(theme.light)
}

let reassignIn = 0
const HAUNT_RADIUS = 7

function startsBurst(f: Fixture, t: number) {
  f.nextBurst ??= t + 1 + Math.random() * 6
  if (t < f.nextBurst) return false
  f.burstUntil = t + 0.3 + Math.random() * 0.9
  f.nextBurst = t + 2 + Math.random() * 7
  return true
}

function assignNearest(fixtures: Fixture[], x: number, z: number) {
  const near = fixtures
    .filter((f) => f.on)
    .map((f) => ({ f, d: (f.x - x) ** 2 + (f.z - z) ** 2 }))
    .toSorted((a, b) => a.d - b.d)
  pool.forEach((p, i) => {
    const f = near[i]?.f ?? null
    p.fixture = f
    p.light.visible = !!f
    if (!f) return
    p.light.position.set(f.x, CEILING - 0.08, f.z)
    if (p.light instanceof THREE.SpotLight) p.light.target.position.set(f.x, 0, f.z)
  })
}

export function updateLights(
  fixtures: Fixture[],
  x: number,
  z: number,
  nightShot: boolean,
  dt: number,
  t: number,
  haunt: { x: number; z: number } | null = null,
) {
  if ((reassignIn -= dt) <= 0) {
    reassignIn = 0.25
    assignNearest(fixtures, x, z)
  }
  let sparked: Fixture | null = null
  for (const { light, fixture } of pool) {
    if (!fixture) continue
    if (fixture.flicker && startsBurst(fixture, t)) sparked = fixture
    const failing = fixture.flicker && t < (fixture.burstUntil ?? 0)
    const haunted = !!haunt && Math.hypot(fixture.x - haunt.x, fixture.z - haunt.z) < HAUNT_RADIUS
    const dim =
      (failing && (Math.sin(t * 47 + fixture.x) > 0 || Math.random() < 0.3)) ||
      (haunted && Math.random() < 0.4)
    if (haunted && !sparked && Math.random() < dt * 0.8) sparked = fixture
    const power = light instanceof THREE.SpotLight ? SPOT_POWER : POINT_POWER
    light.intensity = power * (dim ? 0.1 : 1) * (nightShot ? 0.6 : 1)
  }
  ambient.intensity = nightShot ? 0.9 : ambientLevel
  return { nearest: pool[0].fixture, sparked }
}
