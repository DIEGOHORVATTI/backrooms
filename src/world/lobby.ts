import * as THREE from 'three'
import { CELL, GRID, WALL_THICKNESS } from '../config'
import { chalkDoor } from './chalkDoor'
import { Collision } from './collision'
import { office, rng } from './office'
import { addFixtures, addFloorAndCeiling, addWalls } from './shell'
import { type DoorAction, type LobbyDoor, applyAtmosphere, ceilingFixtures, mount } from './stage'
import { THEMES, surfacesOf } from './themes'
import { roomSegments, segmentBox } from './walls'

const LOBBY_W = 3
const LOBBY_D = 2
const DOORS: { x: number; action: DoorAction; label: string; delay: number }[] = [
  { x: CELL / 2 + 0.4, action: 'solo', label: 'SOZINHO', delay: 0.8 },
  { x: LOBBY_W * CELL - CELL / 2 - 0.4, action: 'invite', label: 'COM AMIGO', delay: 3.2 },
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
  const drawings = DOORS.map((d) => {
    const drawing = chalkDoor(d.label, d.delay, random)
    drawing.mesh.position.set(d.x, 0, WALL_THICKNESS / 2)
    group.add(drawing.mesh)
    return drawing
  })
  const doors: LobbyDoor[] = DOORS.map((d, i) => ({
    x: d.x,
    z: 0.2,
    action: d.action,
    ready: drawings[i].ready,
  }))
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
    tick: (dt) => {
      for (const d of drawings) d.update(dt)
    },
  })
}
