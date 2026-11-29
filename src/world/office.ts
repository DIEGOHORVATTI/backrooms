export type Plan = {
  w: number
  h: number
  hW: boolean[][]
  vW: boolean[][]
  pillars: [number, number][]
}

export type Cell = [number, number]

export const DIRS: readonly Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

export function rng(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function canMove(p: Plan, x: number, y: number, dx: number, dy: number) {
  if (dx === 1) return !p.vW[y][x + 1]
  if (dx === -1) return !p.vW[y][x]
  if (dy === 1) return !p.hW[y + 1][x]
  return !p.hW[y][x]
}

function setEdge(p: Plan, x: number, y: number, dx: number, dy: number, wall: boolean) {
  if (dx === 1) p.vW[y][x + 1] = wall
  else if (dx === -1) p.vW[y][x] = wall
  else if (dy === 1) p.hW[y + 1][x] = wall
  else p.hW[y][x] = wall
}

const inside = (p: Plan, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h

function carveSpanningTree(p: Plan, random: () => number) {
  const seen = Array.from({ length: p.h }, () => Array.from({ length: p.w }, () => false))
  const stack: Cell[] = [[0, 0]]
  seen[0][0] = true
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]
    const next = DIRS.filter(([dx, dy]) => inside(p, x + dx, y + dy) && !seen[y + dy][x + dx])
    if (!next.length) {
      stack.pop()
      continue
    }
    const [dx, dy] = next[Math.floor(random() * next.length)]
    setEdge(p, x, y, dx, dy, false)
    seen[y + dy][x + dx] = true
    stack.push([x + dx, y + dy])
  }
}

function openInteriorWalls(p: Plan, random: () => number, open: number) {
  for (let y = 1; y < p.h; y++)
    for (let x = 0; x < p.w; x++) if (p.hW[y][x] && random() < open) p.hW[y][x] = false
  for (let y = 0; y < p.h; y++)
    for (let x = 1; x < p.w; x++) if (p.vW[y][x] && random() < open) p.vW[y][x] = false
}

function placePillars(p: Plan, random: () => number, chance: number) {
  for (let vy = 1; vy < p.h; vy++)
    for (let vx = 1; vx < p.w; vx++) {
      const touched = p.hW[vy][vx - 1] || p.hW[vy][vx] || p.vW[vy - 1][vx] || p.vW[vy][vx]
      if (!touched && random() < chance) p.pillars.push([vx, vy])
    }
}

export function office(
  w: number,
  h: number,
  random: () => number,
  { open = 0.45, pillars = 0.2 } = {},
) {
  const p: Plan = {
    w,
    h,
    hW: Array.from({ length: h + 1 }, () => Array.from({ length: w }, () => true)),
    vW: Array.from({ length: h }, () => Array.from({ length: w + 1 }, () => true)),
    pillars: [],
  }
  carveSpanningTree(p, random)
  openInteriorWalls(p, random, open)
  placePillars(p, random, pillars)
  return p
}

export function bfs(p: Plan, sx: number, sy: number) {
  const d = Array.from({ length: p.h }, () => Array.from({ length: p.w }, () => Infinity))
  d[sy][sx] = 0
  const queue: Cell[] = [[sx, sy]]
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]
    for (const [dx, dy] of DIRS) {
      const nx = x + dx
      const ny = y + dy
      if (!inside(p, nx, ny) || d[ny][nx] !== Infinity || !canMove(p, x, y, dx, dy)) continue
      d[ny][nx] = d[y][x] + 1
      queue.push([nx, ny])
    }
  }
  return d
}

export function farthestCell(p: Plan): Cell {
  const d = bfs(p, 0, 0)
  let best: Cell = [0, 0]
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) if (d[y][x] > d[best[1]][best[0]]) best = [x, y]
  return best
}

export function wallsAround(p: Plan, x: number, y: number) {
  return DIRS.filter(([dx, dy]) => !canMove(p, x, y, dx, dy))
}
