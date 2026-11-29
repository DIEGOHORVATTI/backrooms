import { CELL, WALL_THICKNESS } from '../config'
import type { Box } from './collision'
import type { Plan } from './office'

export type WallSegment = [x: number, z: number, vertical: boolean]

export function planSegments(plan: Plan) {
  const segs: WallSegment[] = []
  for (let y = 0; y <= plan.h; y++)
    for (let x = 0; x < plan.w; x++)
      if (plan.hW[y][x]) segs.push([x * CELL + CELL / 2, y * CELL, false])
  for (let y = 0; y < plan.h; y++)
    for (let x = 0; x <= plan.w; x++)
      if (plan.vW[y][x]) segs.push([x * CELL, y * CELL + CELL / 2, true])
  return segs
}

export function roomSegments(w: number, d: number) {
  const segs: WallSegment[] = []
  for (let x = 0; x < w; x++)
    segs.push([x * CELL + CELL / 2, 0, false], [x * CELL + CELL / 2, d * CELL, false])
  for (let z = 0; z < d; z++)
    segs.push([0, z * CELL + CELL / 2, true], [w * CELL, z * CELL + CELL / 2, true])
  return segs
}

export function segmentBox([x, z, vertical]: WallSegment): Box {
  const hx = vertical ? WALL_THICKNESS / 2 : (CELL + WALL_THICKNESS) / 2
  const hz = vertical ? (CELL + WALL_THICKNESS) / 2 : WALL_THICKNESS / 2
  return [x - hx, z - hz, x + hx, z + hz]
}

export const pillarBox = (x: number, z: number): Box => [x - 0.28, z - 0.28, x + 0.28, z + 0.28]
