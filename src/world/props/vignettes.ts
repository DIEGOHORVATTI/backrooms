import { CEILING } from '../../config'
import type { Item } from './catalog'

export type Vignette =
  | 'chairs'
  | 'crts'
  | 'boxes'
  | 'cooler'
  | 'clothes'
  | 'row'
  | 'living'
  | 'bedroom'
  | 'infirmary'
  | 'fridge'
  | 'shelf'
  | 'tvset'
  | 'vending'
  | 'sofa'
  | 'cabinet'
  | 'racks'
  | 'terminal'
  | 'portraits'
  | 'chandelier'
  | 'windows'
  | 'puddles'
  | 'exitSigns'

export const WALL_VIGNETTES = new Set<Vignette>([
  'crts',
  'boxes',
  'cooler',
  'row',
  'living',
  'bedroom',
  'infirmary',
  'fridge',
  'shelf',
  'tvset',
  'vending',
  'sofa',
  'cabinet',
  'racks',
  'terminal',
  'portraits',
  'windows',
  'exitSigns',
])

export type Placer = {
  put: (k: Item, x: number, y: number, z: number, yaw: number, half: number) => void
  random: () => number
  jitter: () => number
  byWall: (gap: number, along?: number) => [number, number, number]
  x0: number
  z0: number
}

const againstWall = (k: Item, gap: number, slide: number, half: number) => (p: Placer) => {
  const [x, z, yaw] = p.byWall(gap, (p.random() - 0.5) * slide)
  p.put(k, x, 0, z, yaw, half)
}

const lampBeside = (p: Placer, along: number, chance: number) => {
  if (p.random() >= chance) return
  const [x, z, yaw] = p.byWall(0.3, along)
  p.put('lamp', x, 0, z, yaw, 0.2)
}

const PLACE: Record<Vignette, (p: Placer) => void> = {
  chairs: (p) => {
    const n = 1 + Math.floor(p.random() * 3)
    for (let i = 0; i < n; i++)
      p.put('chair', p.x0 + p.jitter(), 0, p.z0 + p.jitter(), p.random() * Math.PI * 2, 0.35)
  },
  crts: (p) => {
    const [x, z, yaw] = p.byWall(0.4, (p.random() - 0.5) * 1.2)
    const n = 2 + Math.floor(p.random() * 3)
    for (let i = 0; i < n; i++)
      p.put('crt', x, i * 0.5, z, yaw + (p.random() - 0.5) * 0.5, i ? 0 : 0.4)
  },
  boxes: againstWall('boxes', 0.6, 1.2, 0.6),
  cooler: againstWall('cooler', 0.3, 1.6, 0.25),
  clothes: (p) =>
    p.put('clothes', p.x0 + p.jitter(), 0, p.z0 + p.jitter(), p.random() * Math.PI * 2, 0),
  row: (p) => {
    const item = p.random() < 0.5 ? 'chair' : 'cooler'
    for (let i = -2; i <= 2; i++) {
      const [x, z, yaw] = p.byWall(0.45, i * 0.62)
      p.put(item, x, 0, z, yaw, 0.28)
    }
  },
  living: againstWall('armchair', 1.0, 0.4, 0.8),
  bedroom: (p) => {
    const [x, z, yaw] = p.byWall(0.5, (p.random() - 0.5) * 0.4)
    p.put('bed', x, 0, z, yaw + Math.PI / 2, 0.5)
    lampBeside(p, 1.35, 0.6)
  },
  infirmary: (p) => {
    const [x, z, yaw] = p.byWall(0.5, 0)
    p.put('bed', x, 0, z, yaw + Math.PI / 2, 0.5)
  },
  fridge: againstWall('fridge', 0.35, 1.6, 0.35),
  shelf: againstWall('shelf', 0.5, 0.8, 0.6),
  tvset: (p) => {
    const [x, z, yaw] = p.byWall(0.3, (p.random() - 0.5) * 1.0)
    p.put('tv', x, 0, z, yaw, 0.45)
    p.put('crt', x, 0.55, z, yaw + (p.random() - 0.5) * 0.2, 0)
    lampBeside(p, 1.1, 0.5)
  },
  vending: (p) => {
    const n = 1 + Math.floor(p.random() * 2)
    for (let i = 0; i < n; i++) {
      const [x, z, yaw] = p.byWall(0.35, (i - (n - 1) / 2) * 0.75)
      p.put('vending', x, 0, z, yaw, 0.3)
    }
  },
  sofa: againstWall('sofa', 0.65, 0.6, 0.6),
  cabinet: againstWall('cabinet', 0.5, 1.2, 0.6),
  racks: (p) => {
    for (const along of [-0.8, 0.8]) {
      const [x, z, yaw] = p.byWall(0.32, along)
      p.put('rack', x, 0, z, yaw, 0.35)
    }
    if (p.random() < 0.6) {
      const [x, z, yaw] = p.byWall(1.2, (p.random() - 0.5) * 1.4)
      p.put('boxes', x, 0, z, yaw + p.random(), 0.5)
    }
  },
  terminal: (p) => {
    const [x, z, yaw] = p.byWall(0.6, (p.random() - 0.5) * 1.2)
    p.put('boxes', x, 0, z, yaw, 0.6)
    p.put('crt', x, 0.85, z, yaw + (p.random() - 0.5) * 0.3, 0)
    const [cx, cz] = p.byWall(1.4, (p.random() - 0.5) * 0.6)
    p.put('chair', cx, 0, cz, yaw + Math.PI + (p.random() - 0.5) * 0.6, 0.35)
  },
  portraits: (p) => {
    const [x, z, yaw] = p.byWall(0.1, (p.random() - 0.5) * 0.6)
    p.put(p.random() < 0.5 ? 'portrait' : 'frame', x, 1.2, z, yaw, 0)
    for (const along of [-0.75, 0.75]) {
      const [sx, sz] = p.byWall(0.12, along)
      if (p.random() < 0.7) p.put('sconce', sx, 1.45, sz, yaw, 0)
    }
  },
  chandelier: (p) => p.put('chandelier', p.x0, CEILING - 1.0, p.z0, p.random() * Math.PI, 0),
  windows: (p) => {
    for (const along of p.random() < 0.5 ? [0] : [-0.75, 0.75]) {
      const [x, z, yaw] = p.byWall(0.09, along)
      p.put('window', x, 1.55, z, yaw, 0)
    }
  },
  puddles: (p) => {
    const n = 1 + Math.floor(p.random() * 3)
    for (let i = 0; i < n; i++)
      p.put('puddle', p.x0 + p.jitter(), 0, p.z0 + p.jitter(), p.random() * Math.PI, 0)
  },
  exitSigns: (p) => {
    const [x, z, yaw] = p.byWall(0.1, (p.random() - 0.5) * 1.2)
    p.put('exit', x, 2.3, z, yaw, 0)
  },
}

export const placeVignette = (kind: Vignette, p: Placer) => PLACE[kind](p)
