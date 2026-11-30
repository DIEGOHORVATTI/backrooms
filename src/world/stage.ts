import { setAmbience, setDripSpots } from '../audio/ambience'
import * as THREE from 'three'
import { CELL, GRID, MAP_SIZE, WALL_THICKNESS } from '../config'
import { chalkDoor } from './chalkDoor'
import { scene } from '../render/renderer'
import { Collision } from './collision'
import { addPipes, entrySign, exitSign } from './decor'
import { FEATURES } from './features'
import { door, radio } from './door'
import type { Fixture } from './lights'
import { lightTheme } from './lights'
import { type Plan, canMove, farthestCell, office, rng, wallsAround } from './office'
import { addTown, scatter } from './props/scatter'
import { skySmiles } from './skySmiles'
import { addFixtures, addFloorAndCeiling, addHills, addPillars, addWalls } from './shell'
import type { PropSet } from './props/sets'
import { THEMES, type ThemeName, surfacesOf } from './themes'
import { pillarBox, planSegments, segmentBox } from './walls'

export type Point = { x: number; z: number }
export type ModeKind = 'hunt' | 'infect' | 'tapes'
export type DoorAction = 'solo' | 'invite' | ModeKind
export type LobbyDoor = Point & { action: DoorAction }

export type Stage = {
  kind: 'lobby' | 'level' | ModeKind
  group: THREE.Group
  props: THREE.Group
  plan: Plan
  collision: Collision
  fixtures: Fixture[]
  exit: Point | null
  entry: Point | null
  arrival: Point & { yaw: number }
  radio: Point | null
  doors: LobbyDoor[]
  wardrobe?: Point
  start: Point & { yaw: number }
  tick: (dt: number, px: number, pz: number) => void
  leave: () => void
  featureCells?: [number, number][]
}

let current: Stage | null = null

export function mount(stage: Stage) {
  if (current) {
    current.leave()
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

export function applyAtmosphere(name: ThemeName) {
  const theme = THEMES[name]
  scene.background = new THREE.Color(theme.fog)
  scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity)
  lightTheme(theme)
  setAmbience(theme.sound)
  return theme
}

export function ceilingFixtures(w: number, d: number, random: () => number, lampsOn: number) {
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

function entryWay(way: 'chalk' | 'door', random: () => number) {
  if (way === 'chalk') {
    const drawing = chalkDoor('VOLTAR', random)
    drawing.position.x = CELL / 2
    drawing.position.z += WALL_THICKNESS / 2
    return drawing
  }
  const back = door()
  back.position.set(CELL / 2, 0, WALL_THICKNESS / 2 + 0.08)
  const sign = entrySign()
  sign.position.y = 2.3
  back.add(sign)
  return back
}

const ARRIVAL = 1.18

function arrivalBy(exit: Point, turn: number, collision: Collision) {
  const ways = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map((a) => turn + a)
  const a =
    ways.find(
      (w) => !collision.blocked(exit.x + Math.sin(w) * ARRIVAL, exit.z + Math.cos(w) * ARRIVAL),
    ) ?? turn
  return { x: exit.x + Math.sin(a) * ARRIVAL, z: exit.z + Math.cos(a) * ARRIVAL, yaw: a + Math.PI }
}

type LevelOptions = {
  size?: number
  props?: PropSet
  mode?: ModeKind
  clear?: [number, number][]
}

export function buildLevel(
  themeName: ThemeName,
  seed: number,
  way: 'chalk' | 'door',
  { size = GRID, props: propSet, mode, clear = [] }: LevelOptions = {},
) {
  const random = rng(seed)
  const theme = applyAtmosphere(themeName)
  const surfaces = surfacesOf(themeName)
  const plan = office(size, size, random)
  const group = new THREE.Group()
  const segs = planSegments(plan)
  const pillars = plan.pillars.map(([vx, vy]): [number, number] => [vx * CELL, vy * CELL])
  const [ex, ez] = farthestCell(plan)
  const feature = theme.feature
    ? FEATURES[theme.feature]({
        plan,
        random,
        surfaces,
        free: (cx, cz) => cx + cz >= 3 && !(cx === ex && cz === ez),
      })
    : null
  addWalls(group, surfaces, segs)
  addPillars(group, surfaces, pillars)
  addFloorAndCeiling(group, surfaces, size * CELL, size * CELL, theme, feature?.holes)
  if (feature) group.add(feature.group)
  const sky = theme.outdoor ? skySmiles(group, random) : null
  if (theme.outdoor) {
    addHills(group, MAP_SIZE, random)
    addTown(group, MAP_SIZE, random)
  }
  const fixtures = theme.outdoor ? [] : ceilingFixtures(size, size, random, theme.lampsOn)
  addFixtures(group, fixtures, theme.light, theme.fixture)
  const collision = new Collision([
    ...segs.map(segmentBox),
    ...pillars.map(([x, z]) => pillarBox(x, z)),
  ])

  const exit = { x: ex * CELL + CELL / 2, z: ez * CELL + CELL / 2 }
  const exitDoor = door()
  exitDoor.position.set(exit.x, 0, exit.z)
  exitDoor.rotation.y = random() * Math.PI * 2
  if (!theme.outdoor) {
    const sign = exitSign()
    sign.position.y = 2.3
    exitDoor.add(sign)
  }
  group.add(entryWay(way, random))
  if (theme.pipes) addPipes(group, random, theme.pipes)
  const radioSpot = { x: exit.x + 0.9, z: exit.z + 0.4 }
  const box = radio()
  box.position.set(radioSpot.x, 0.1, radioSpot.z)
  box.rotation.y = 0.6
  if (!mode) group.add(exitDoor, box)

  const props = new THREE.Group()
  group.add(props)
  const set = propSet ?? theme.props
  if (set)
    collision.props = scatter(props, {
      random,
      set,
      skip: (cx, cz) =>
        cx >= size ||
        cz >= size ||
        cx + cz < 2 ||
        (cx === ex && cz === ez) ||
        clear.some(([kx, kz]) => kx === cx && kz === cz) ||
        !!feature?.cells.some(([fx, fz]) => fx === cx && fz === cz),
      wallsOf: (cx, cz) => wallsAround(plan, cx, cz),
    })
  if (feature) collision.props.push(...feature.colliders)
  const arrival = arrivalBy(exit, exitDoor.rotation.y, collision)
  setDripSpots(
    theme.water
      ? null
      : props.children.filter((o) => o.name === 'puddle').map((o) => o.position.clone()),
  )

  const yaw = canMove(plan, 0, 0, 1, 0) ? -Math.PI / 2 : Math.PI
  return mount({
    kind: mode ?? 'level',
    group,
    props,
    plan,
    collision,
    fixtures,
    exit: mode ? null : exit,
    entry: { x: CELL / 2, z: 0.3 },
    arrival,
    radio: mode ? null : radioSpot,
    doors: [],
    start: { x: CELL / 2, z: CELL / 2, yaw },
    featureCells: feature?.cells,
    tick: (dt, px, pz) => {
      feature?.tick(dt, px, pz)
      sky?.(dt, px, pz)
    },
    leave: feature?.leave ?? (() => {}),
  })
}
