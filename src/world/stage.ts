import * as THREE from 'three'
import { CELL, GRID, MAP_SIZE, WALL_THICKNESS } from '../config'
import { scene } from '../render/renderer'
import { Collision } from './collision'
import { door, radio } from './door'
import type { Fixture } from './lights'
import { lightTheme } from './lights'
import { type Plan, canMove, farthestCell, office, rng, wallsAround } from './office'
import { scatter } from './props'
import { addFixtures, addFloorAndCeiling, addPillars, addWalls } from './shell'
import { THEMES, type ThemeName, surfacesOf } from './themes'
import { pillarBox, planSegments, roomSegments, segmentBox } from './walls'

export type Point = { x: number; z: number }
export type DoorAction = 'solo' | 'invite'
export type LobbyDoor = Point & { action: DoorAction }

export type Stage = {
  kind: 'lobby' | 'level'
  group: THREE.Group
  props: THREE.Group
  plan: Plan
  collision: Collision
  fixtures: Fixture[]
  exit: Point | null
  radio: Point | null
  doors: LobbyDoor[]
  start: Point & { yaw: number }
}

let current: Stage | null = null

function mount(stage: Stage) {
  if (current) {
    scene.remove(current.group)
    current.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
      if (o instanceof THREE.Mesh) o.geometry.dispose()
    })
  }
  scene.add(stage.group)
  current = stage
  return stage
}

function applyAtmosphere(name: ThemeName) {
  const theme = THEMES[name]
  scene.background = new THREE.Color(theme.fog)
  scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity)
  lightTheme(theme)
  return theme
}

function ceilingFixtures(w: number, d: number, random: () => number, lampsOn: number) {
  const fixtures: Fixture[] = []
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const roll = random()
      const on = roll < lampsOn
      fixtures.push({
        x: x * CELL + CELL / 2,
        z: y * CELL + CELL / 2,
        on,
        flicker: on && roll > lampsOn - 0.08,
      })
    }
  return fixtures
}

export function buildLevel(themeName: ThemeName) {
  const random = rng((Math.random() * 1e9) | 0)
  const theme = applyAtmosphere(themeName)
  const surfaces = surfacesOf(themeName)
  const plan = office(GRID, GRID, random)
  const group = new THREE.Group()
  const segs = planSegments(plan)
  const pillars = plan.pillars.map(([vx, vy]): [number, number] => [vx * CELL, vy * CELL])
  addWalls(group, surfaces, segs)
  addPillars(group, surfaces, pillars)
  addFloorAndCeiling(group, surfaces, MAP_SIZE, MAP_SIZE, theme.water)
  const fixtures = ceilingFixtures(GRID, GRID, random, theme.lampsOn)
  addFixtures(group, fixtures, theme.light)
  const collision = new Collision([
    ...segs.map(segmentBox),
    ...pillars.map(([x, z]) => pillarBox(x, z)),
  ])

  const [ex, ez] = farthestCell(plan)
  const exit = { x: ex * CELL + CELL / 2, z: ez * CELL + CELL / 2 }
  const exitDoor = door()
  exitDoor.position.set(exit.x, 0, exit.z)
  exitDoor.rotation.y = random() * Math.PI * 2
  const radioSpot = { x: exit.x + 0.9, z: exit.z + 0.4 }
  const box = radio()
  box.position.set(radioSpot.x, 0.1, radioSpot.z)
  box.rotation.y = 0.6
  group.add(exitDoor, box)

  const props = new THREE.Group()
  group.add(props)
  if (theme.props)
    collision.props = scatter(props, {
      random,
      set: theme.props,
      skip: (cx, cz) => cx + cz < 2 || (cx === ex && cz === ez),
      wallsOf: (cx, cz) => wallsAround(plan, cx, cz),
    })

  const yaw = canMove(plan, 0, 0, 1, 0) ? -Math.PI / 2 : Math.PI
  return mount({
    kind: 'level',
    group,
    props,
    plan,
    collision,
    fixtures,
    exit,
    radio: radioSpot,
    doors: [],
    start: { x: CELL / 2, z: CELL / 2, yaw },
  })
}

const LOBBY_W = 3
const LOBBY_D = 2

export function buildLobby() {
  applyAtmosphere('yellow')
  const surfaces = surfacesOf('yellow')
  const group = new THREE.Group()
  const segs = roomSegments(LOBBY_W, LOBBY_D)
  addWalls(group, surfaces, segs)
  addFloorAndCeiling(group, surfaces, LOBBY_W * CELL, LOBBY_D * CELL, false)
  const fixtures = ceilingFixtures(LOBBY_W, LOBBY_D, () => 0.5, 1)
  fixtures[fixtures.length - 1].flicker = true
  addFixtures(group, fixtures, THEMES.yellow.light)
  const doors: LobbyDoor[] = [
    { x: CELL / 2 + 0.4, z: 0.2, action: 'solo' },
    { x: LOBBY_W * CELL - CELL / 2 - 0.4, z: 0.2, action: 'invite' },
  ]
  for (const d of doors) {
    const mesh = door(d.action === 'solo' ? 'JOGAR SOZINHO' : 'CHAMAR AMIGO')
    mesh.position.set(d.x, 0, WALL_THICKNESS / 2 + 0.01)
    group.add(mesh)
  }
  const props = new THREE.Group()
  group.add(props)
  return mount({
    kind: 'lobby',
    group,
    props,
    plan: office(GRID, GRID, rng(1)),
    collision: new Collision(segs.map(segmentBox)),
    fixtures,
    exit: null,
    radio: null,
    doors,
    start: { x: 1.5 * CELL, z: LOBBY_D * CELL - 1.2, yaw: 0 },
  })
}
