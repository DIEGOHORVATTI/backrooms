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

const LOBBY_W = 3
const LOBBY_D = 2
const DOORS: { x: number; action: DoorAction; label: string }[] = [
  { x: CELL / 2 + 0.4, action: 'solo', label: 'SOZINHO' },
  { x: LOBBY_W * CELL - CELL / 2 - 0.4, action: 'invite', label: 'COM AMIGO' },
]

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
  }
  const closet = wardrobe()
  closet.position.set(WALL_THICKNESS / 2 + 0.3, 0, CELL)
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
    note.position.set(LOBBY_W * CELL - WALL_THICKNESS / 2 - 0.012, 1.45, CELL)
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
      props: [[0, CELL - 0.6, WALL_THICKNESS / 2 + 0.6, CELL + 0.6]],
    }),
    fixtures,
    exit: null,
    radio: null,
    doors,
    wardrobe: { x: WALL_THICKNESS / 2 + 1.0, z: CELL },
    start: { x: 1.5 * CELL, z: LOBBY_D * CELL - 1.2, yaw: 0 },
    tick: () => {},
    leave: () => {},
  })
}
