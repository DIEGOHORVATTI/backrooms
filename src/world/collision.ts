import { CELL, GRID, PLAYER_RADIUS } from '../config'
import { clamp } from '../util/math'

export type Box = readonly [number, number, number, number]

export const cellOf = (x: number, z: number): [number, number] => [
  clamp(Math.floor(x / CELL), 0, GRID - 1),
  clamp(Math.floor(z / CELL), 0, GRID - 1),
]

export const cellCenter = (c: number) => c * CELL + CELL / 2

function circleHitsBox(x: number, z: number, radius: number, b: Box) {
  const cx = clamp(x, b[0], b[2])
  const cz = clamp(z, b[1], b[3])
  return (x - cx) ** 2 + (z - cz) ** 2 < radius * radius
}

function segmentHitsBox(ax: number, az: number, bx: number, bz: number, b: Box) {
  let t0 = 0
  let t1 = 1
  const axes: [number, number, number, number][] = [
    [ax, bx - ax, b[0], b[2]],
    [az, bz - az, b[1], b[3]],
  ]
  for (const [p, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return false
      continue
    }
    const u0 = (lo - p) / d
    const u1 = (hi - p) / d
    t0 = Math.max(t0, Math.min(u0, u1))
    t1 = Math.min(t1, Math.max(u0, u1))
    if (t0 > t1) return false
  }
  return true
}

const cellIndex = (v: number) => clamp(Math.floor(v / CELL), 0, GRID - 1)

export class Collision {
  props: Box[] = []
  private grid: Box[][][]

  constructor(walls: Box[]) {
    this.grid = Array.from({ length: GRID }, () => Array.from({ length: GRID }, () => []))
    for (const b of walls)
      for (let z = cellIndex(b[1] - 0.5); z <= cellIndex(b[3] + 0.5); z++)
        for (let x = cellIndex(b[0] - 0.5); x <= cellIndex(b[2] + 0.5); x++) this.grid[z][x].push(b)
  }

  private near(x: number, z: number) {
    const [cx, cz] = cellOf(x, z)
    return this.grid[cz][cx]
  }

  blocked(x: number, z: number, radius = PLAYER_RADIUS) {
    const nearProp = (b: Box) =>
      Math.abs(x - (b[0] + b[2]) / 2) < 2 && Math.abs(z - (b[1] + b[3]) / 2) < 2
    return (
      this.props.some((b) => nearProp(b) && circleHitsBox(x, z, radius, b)) ||
      this.near(x, z).some((b) => circleHitsBox(x, z, radius, b))
    )
  }

  sees(ax: number, az: number, bx: number, bz: number) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.25)) + 1
    const tested = new Set<Box>()
    for (let i = 0; i <= steps; i++) {
      const k = i / steps
      for (const b of this.near(ax + (bx - ax) * k, az + (bz - az) * k)) {
        if (tested.has(b)) continue
        tested.add(b)
        if (segmentHitsBox(ax, az, bx, bz, b)) return false
      }
    }
    return true
  }
}

export const NO_WALLS = new Collision([])
