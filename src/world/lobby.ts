import * as THREE from 'three'
import { CELL, GRID, WALL_THICKNESS } from '../config'
import { IS_TOUCH } from '../device'
import { chalkDoor, chalkNote } from './chalkDoor'
import { Collision } from './collision'
import { office, rng } from './office'
import { addFixtures, addFloorAndCeiling, addWalls } from './shell'
import { type DoorAction, type LobbyDoor, applyAtmosphere, ceilingFixtures, mount } from './stage'
import { THEMES, surfacesOf } from './themes'
import { roomSegments, segmentBox } from './walls'
import { wardrobe } from './wardrobe'

const drawings = new Map<DoorAction, { mesh: THREE.Mesh; label: string }>()

export function setDoorLabel(action: DoorAction, label: string) {
  const old = drawings.get(action)
  if (!old || old.label === label || !old.mesh.parent) return
  const fresh = chalkDoor(label, Math.random)
  fresh.position.copy(old.mesh.position)
  old.mesh.parent.add(fresh)
  old.mesh.removeFromParent()
  ;(old.mesh.material as THREE.MeshStandardMaterial).map?.dispose()
  drawings.set(action, { mesh: fresh, label })
}

const LOBBY_W = 4
const LOBBY_D = 3
const CLOSET = { x: WALL_THICKNESS / 2 + 0.2, z: LOBBY_D * CELL - WALL_THICKNESS / 2 - 0.48 }
const DOOR_LABELS: [DoorAction, string][] = [
  ['solo', 'SOZINHO'],
  ['hunt', 'ESCONDER'],
  ['infect', 'CONTÁGIO'],
  ['tapes', 'FITAS'],
  ['invite', 'COM AMIGO'],
]
const FIRST_DOOR = CELL / 2 + 0.4
const DOOR_GAP = (LOBBY_W * CELL - 2 * FIRST_DOOR) / (DOOR_LABELS.length - 1)
const DOORS = DOOR_LABELS.map(([action, label], k) => ({
  x: FIRST_DOOR + k * DOOR_GAP,
  action,
  label,
}))

export function buildLobby() {
  applyAtmosphere('yellow')
  const surfaces = surfacesOf('yellow')
  const group = new THREE.Group()
  const segs = roomSegments(LOBBY_W, LOBBY_D)
  addWalls(group, surfaces, segs)
  addFloorAndCeiling(group, surfaces, LOBBY_W * CELL, LOBBY_D * CELL, {
    water: false,
    outdoor: false,
  })
  const fixtures = ceilingFixtures(LOBBY_W, LOBBY_D, () => 0.5, 1)
  fixtures[fixtures.length - 1].flicker = true
  addFixtures(group, fixtures, THEMES.yellow.light)
  const random = rng((Math.random() * 1e9) | 0)
  for (const d of DOORS) {
    const drawing = chalkDoor(d.label, random)
    drawing.position.x = d.x
    drawing.position.z += WALL_THICKNESS / 2
    group.add(drawing)
    drawings.set(d.action, { mesh: drawing, label: d.label })
  }
  const closet = wardrobe()
  closet.position.set(CLOSET.x, 0, CLOSET.z)
  closet.rotation.y = Math.PI / 2
  group.add(closet)
  if (!IS_TOUCH) {
    const note = chalkNote('CONTROLES', [
      'W A S D  andar',
      'MOUSE  olhar',
      'SHIFT  correr',
      'ESPAÇO  pular',
      'C  filmadora',
      'F  visão noturna',
    ])
    note.position.set(LOBBY_W * CELL - WALL_THICKNESS / 2 - 0.012, 1.45, (LOBBY_D * CELL) / 2)
    note.rotation.y = -Math.PI / 2
    group.add(note)
  }
  const doors: LobbyDoor[] = DOORS.map((d) => ({ x: d.x, z: 0.2, action: d.action }))
  const props = new THREE.Group()
  group.add(props)
  return mount({
    kind: 'lobby',
    group,
    props,
    plan: office(GRID, GRID, rng(1)),
    collision: Object.assign(new Collision(segs.map(segmentBox)), {
      props: [[0, CLOSET.z - 0.6, CLOSET.x + 0.3, LOBBY_D * CELL]],
    }),
    fixtures,
    exit: null,
    radio: null,
    doors,
    wardrobe: { x: CLOSET.x + 0.7, z: CLOSET.z },
    entry: null,
    arrival: { x: DOORS[0].x, z: 1.4, yaw: Math.PI },
    start: { x: (LOBBY_W * CELL) / 2, z: LOBBY_D * CELL - 1.6, yaw: 0 },
    tick: () => {},
    leave: () => {},
  })
}
