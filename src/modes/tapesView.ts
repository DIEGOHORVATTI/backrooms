import * as THREE from 'three'
import { CELL } from '../config'
import { session } from '../game/session'
import * as ghosts from '../net/ghosts'
import { net } from '../net/link'
import type { Board } from '../net/protocol'
import type { Stage } from '../world/stage'
import { BASE_CELLS, BASE_COLORS } from './slots'

const shell = new THREE.BoxGeometry(0.4, 0.07, 0.24)
const strip = new THREE.BoxGeometry(0.27, 0.072, 0.1)
const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 })
const gold = new THREE.MeshStandardMaterial({
  color: 0xd9a520,
  emissive: 0x7a5400,
  metalness: 0.6,
  roughness: 0.35,
})
const label = new THREE.MeshStandardMaterial({ color: 0xf4f0e0, emissive: 0x555044 })

type Pad = { mesh: THREE.Mesh; lock: THREE.Mesh; key: string }
type View = { stage: Stage; group: THREE.Group; tapes: Map<number, THREE.Mesh>; pads: Pad[] }

let view: View | null = null

function cassette() {
  const m = new THREE.Mesh(shell, black)
  m.add(new THREE.Mesh(strip, label))
  return m
}

function padTexture(slot: number, mine: boolean) {
  const [name, color] = BASE_COLORS[slot]
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d') as CanvasRenderingContext2D
  x.globalAlpha = 0.35
  x.fillStyle = color
  x.fillRect(0, 0, 256, 256)
  x.globalAlpha = 1
  x.strokeStyle = color
  x.lineWidth = 14
  x.strokeRect(7, 7, 242, 242)
  x.fillStyle = '#fff'
  x.font = 'bold 34px Arial, sans-serif'
  x.textAlign = 'center'
  x.fillText(mine ? 'SUA BASE' : 'BASE', 128, 110)
  x.fillText(name, 128, 156)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function makePad(slot: number, group: THREE.Group): Pad {
  const [cx, cz] = BASE_CELLS[slot]
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(cx * CELL + CELL / 2, 0.015, cz * CELL + CELL / 2)
  const lock = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.4, 2.4),
    new THREE.MeshBasicMaterial({
      color: BASE_COLORS[slot][1],
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  )
  lock.position.set(mesh.position.x, 1.2, mesh.position.z)
  group.add(mesh, lock)
  return { mesh, lock, key: '' }
}

function ensure() {
  const stage = session.stage
  if (!stage) return null
  if (view?.stage === stage) return view
  const group = new THREE.Group()
  stage.group.add(group)
  view = { stage, group, tapes: new Map(), pads: BASE_CELLS.map((_, k) => makePad(k, group)) }
  return view
}

function placePads(v: View, board: Board) {
  const owners = new Map(Object.entries(board.bases).map(([id, slot]) => [slot, id]))
  v.pads.forEach((pad, slot) => {
    const owner = owners.get(slot)
    const key = owner === undefined ? '' : `${owner === net.id}`
    pad.mesh.visible = !!key
    pad.lock.visible = !!owner && (board.locks[owner] ?? 0) > 0
    if (key === pad.key || !key) return
    pad.key = key
    const m = pad.mesh.material as THREE.MeshBasicMaterial
    m.map?.dispose()
    m.map = padTexture(slot, owner === net.id)
    m.needsUpdate = true
  })
}

export function syncTapes(board: Board, t: number) {
  const v = ensure()
  if (!v) return
  placePads(v, board)
  const stacks = new Map<string, number>()
  const seen = new Set<number>()
  for (const tape of board.tapes) {
    let m = v.tapes.get(tape.i)
    if (!m) {
      m = cassette()
      v.tapes.set(tape.i, m)
      v.group.add(m)
    }
    seen.add(tape.i)
    m.material = tape.gold ? gold : black
    const k = stacks.get(`${tape.at}${tape.owner}`) ?? 0
    stacks.set(`${tape.at}${tape.owner}`, k + 1)
    m.visible = true
    if (tape.at === 'floor') {
      m.position.set(tape.x, 0.14 + Math.sin(t * 3 + tape.i) * 0.04, tape.z)
      m.rotation.set(0, t * 1.5 + tape.i, 0)
    } else if (tape.at === 'carry') {
      const r = tape.owner === net.id ? null : ghosts.remotes.get(tape.owner)?.shown
      m.visible = !!r
      if (r) m.position.set(r.x, 2.0 + k * 0.07, r.z)
      if (r) m.rotation.set(0, r.yaw, 0)
    } else {
      const slot = board.bases[tape.owner]
      if (slot === undefined) {
        m.visible = false
        continue
      }
      const [cx, cz] = BASE_CELLS[slot]
      const col = k % 3
      const row = Math.floor(k / 3) % 3
      const layer = Math.floor(k / 9)
      m.position.set(
        cx * CELL + CELL / 2 - 0.5 + col * 0.5,
        0.05 + layer * 0.075,
        cz * CELL + CELL / 2 - 0.5 + row * 0.5,
      )
      m.rotation.set(0, 0, 0)
    }
  }
  for (const [i, m] of v.tapes)
    if (!seen.has(i)) {
      m.removeFromParent()
      v.tapes.delete(i)
    }
}
