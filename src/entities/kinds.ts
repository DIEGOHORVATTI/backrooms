import type { EntityKind } from '../game/levels'
import { MOTIONS, type Motion } from './motion'
import type { KindConfig } from './types'

const quiet = null
const steps = (freq: number, volume: number) => ({ freq, volume })

export const KINDS: Record<EntityKind, KindConfig> = {
  clark: {
    height: 2.55,
    creep: 0.55,
    leave: 0.9,
    chase: 1.9,
    chaseChance: 0.1,
    rest: [22, 40],
    animSpeed: 0.85,
    step: steps(150, 0.9),
  },
  partygoer: {
    height: 2.35,
    creep: 0.55,
    leave: 0.9,
    chase: 2.0,
    chaseChance: 0.15,
    rest: [18, 34],
    animSpeed: 0.7,
    step: steps(260, 0.5),
  },
  moth: {
    height: 1.4,
    creep: 0.7,
    leave: 1.2,
    chase: 2.1,
    chaseChance: 0.2,
    rest: [16, 30],
    animSpeed: 1,
    step: quiet,
  },
  bacteria: {
    height: 2.7,
    creep: 0.6,
    leave: 1.0,
    chase: 2.2,
    chaseChance: 0.22,
    rest: [14, 28],
    animSpeed: 1,
    step: steps(200, 0.4),
  },
  smiler: {
    height: 2.0,
    creep: 0.6,
    leave: 1.0,
    chase: 2.3,
    chaseChance: 0.28,
    rest: [12, 24],
    animSpeed: 1,
    step: quiet,
  },
  hound: {
    height: 0.9,
    creep: 0.8,
    leave: 1.4,
    chase: 2.6,
    chaseChance: 0.32,
    rest: [12, 22],
    animSpeed: 1,
    step: steps(300, 0.35),
  },
  skinstealer: {
    height: 2.4,
    creep: 0.7,
    leave: 1.1,
    chase: 2.8,
    chaseChance: 0.4,
    rest: [10, 20],
    animSpeed: 1,
    step: steps(150, 0.9),
  },
}

type ModelSource = { url: string; baseYaw: number; motion: Motion }

export const MODELS: Partial<Record<EntityKind, ModelSource>> = {
  clark: { url: 'assets/models/monster.glb', baseYaw: -Math.PI / 2, motion: MOTIONS.float },
  partygoer: { url: 'assets/models/partygoer.glb', baseYaw: 0, motion: MOTIONS.float },
  moth: { url: 'assets/models/moth.glb', baseYaw: 0, motion: MOTIONS.hover },
  bacteria: { url: 'assets/models/bacteria.glb', baseYaw: 0, motion: MOTIONS.float },
  hound: { url: 'assets/models/hound.glb', baseYaw: -Math.PI / 2, motion: MOTIONS.crawl },
  skinstealer: { url: 'assets/models/skinstealer.glb', baseYaw: 0, motion: MOTIONS.float },
}
