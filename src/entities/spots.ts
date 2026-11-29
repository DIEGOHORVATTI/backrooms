import { CELL, GRID } from '../config'
import { player, playerForward } from '../player/state'
import { pick } from '../util/math'
import { cellCenter, cellOf } from '../world/collision'
import { DIRS, bfs, canMove } from '../world/office'
import type { Stage } from '../world/stage'
import type { Entity } from './types'

const NEAREST_APPEARANCE = 7
const FARTHEST_APPEARANCE = 18
const OUT_OF_VIEW = 0.2
const PEEK_SAMPLES = [-1.05, -0.35, 0.35, 1.05]
const BODY_OFFSET = 0.45
const HEAD_MARGIN = 0.4
const MAX_HIDE_STEPS = 8

const outOfView = (x: number, z: number, d: number) => {
  const f = playerForward()
  return ((x - player.x) * f.x + (z - player.z) * f.z) / d < OUT_OF_VIEW
}

export type Peek = { x: number; z: number; headX: number; headZ: number }

export function peekSpot(stage: Stage): Peek | null {
  const found: Peek[] = []
  const { collision } = stage
  for (let cz = 0; cz < GRID; cz++)
    for (let cx = 0; cx < GRID; cx++)
      for (const ox of PEEK_SAMPLES)
        for (const oz of PEEK_SAMPLES) {
          const hx = cellCenter(cx) + ox
          const hz = cellCenter(cz) + oz
          const d = Math.hypot(hx - player.x, hz - player.z)
          if (d < NEAREST_APPEARANCE || d > FARTHEST_APPEARANCE || !outOfView(hx, hz, d)) continue
          if (!collision.sees(hx, hz, player.x, player.z)) continue
          const nx = -(hz - player.z) / d
          const nz = (hx - player.x) / d
          for (const s of [1, -1]) {
            const bx = hx + nx * s * BODY_OFFSET
            const bz = hz + nz * s * BODY_OFFSET
            const bodyHidden = !collision.sees(bx, bz, player.x, player.z)
            const headClear = collision.sees(
              hx - nx * s * HEAD_MARGIN,
              hz - nz * s * HEAD_MARGIN,
              player.x,
              player.z,
            )
            if (bodyHidden && headClear && !collision.blocked(bx, bz, 0.25))
              found.push({ x: bx, z: bz, headX: hx, headZ: hz })
          }
        }
  return found.length ? pick(found) : null
}

export function openVantage(stage: Stage, others: readonly Entity[]) {
  const found: [number, number][] = []
  for (let cz = 0; cz < GRID; cz++)
    for (let cx = 0; cx < GRID; cx++) {
      const x = cellCenter(cx)
      const z = cellCenter(cz)
      const d = Math.hypot(x - player.x, z - player.z)
      if (d < 8 || d > 20 || !outOfView(x, z, d)) continue
      if (others.some((o) => o.state !== 'hidden' && Math.hypot(o.x - x, o.z - z) < 6)) continue
      if (stage.collision.sees(x, z, player.x, player.z)) found.push([x, z])
    }
  return found.length ? pick(found) : null
}

export function behindPlayer(stage: Stage): [number, number] | null {
  const f = playerForward()
  for (let tries = 0; tries < 6; tries++) {
    const d = 3.6 + Math.random() * 1.6
    const a = (Math.random() - 0.5) * 0.9
    const x = player.x - (f.x * Math.cos(a) - f.z * Math.sin(a)) * d
    const z = player.z - (f.z * Math.cos(a) + f.x * Math.sin(a)) * d
    if (!stage.collision.blocked(x, z, 0.35) && stage.collision.sees(x, z, player.x, player.z))
      return [x, z]
  }
  return null
}

export function hidingSpot(stage: Stage, from: Entity): [number, number] | null {
  const [sx, sz] = cellOf(from.x, from.z)
  const d = bfs(stage.plan, sx, sz)
  let best: [number, number, number] | null = null
  for (let cz = 0; cz < GRID; cz++)
    for (let cx = 0; cx < GRID; cx++) {
      const steps = d[cz][cx]
      if (steps < 1 || steps > MAX_HIDE_STEPS || (best && steps >= best[2])) continue
      const x = cellCenter(cx)
      const z = cellCenter(cz)
      if (!stage.collision.sees(x, z, player.x, player.z)) best = [x, z, steps]
    }
  return best && [best[0], best[1]]
}

export function route(stage: Stage, from: Entity, x: number, z: number) {
  const [tx, tz] = cellOf(x, z)
  const d = bfs(stage.plan, tx, tz)
  let [cx, cz] = cellOf(from.x, from.z)
  const path: [number, number][] = []
  for (let i = 0; i < GRID * GRID && d[cz][cx] > 0; i++) {
    let best: [number, number] | null = null
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx
      const nz = cz + dz
      if (nx < 0 || nz < 0 || nx >= GRID || nz >= GRID || !canMove(stage.plan, cx, cz, dx, dz))
        continue
      if (d[nz][nx] < d[cz][cx] && (!best || d[nz][nx] < d[best[1]][best[0]])) best = [nx, nz]
    }
    if (!best) break
    ;[cx, cz] = best
    path.push([cx * CELL + CELL / 2, cz * CELL + CELL / 2])
  }
  path.push([x, z])
  return path
}
