import type { EntityKind } from '../game/levels'
import { MOTIONS, type Motion } from './motion'
import type { KindConfig } from './types'

const quiet = null
const steps = (freq: number, volume: number) => ({ freq, volume })

export const KINDS: Record<EntityKind, KindConfig> = {
  clark: {
    height: 2.55,
    creep: 0.7,
    leave: 0.9,
    chase: 2.2,
    chaseChance: 0.18,
    rest: [14, 26],
    animSpeed: 0.85,
    step: steps(150, 0.9),
  },
  faceling: {
    height: 1.85,
    creep: 0.75,
    leave: 1.0,
    chase: 2.55,
    chaseChance: 0.29,
    rest: [11, 21],
    animSpeed: 1,
    step: steps(220, 0.45),
  },
  partygoer: {
    height: 2.35,
    creep: 0.7,
    leave: 0.9,
    chase: 2.6,
    chaseChance: 0.31,
    rest: [10, 20],
    animSpeed: 0.7,
    step: steps(260, 0.5),
  },
  moth: {
    height: 1.4,
    creep: 0.9,
    leave: 1.2,
    chase: 2.3,
    chaseChance: 0.22,
    rest: [13, 24],
    animSpeed: 1,
    step: quiet,
  },
  bacteria: {
    height: 2.7,
    creep: 0.8,
    leave: 1.0,
    chase: 2.8,
    chaseChance: 0.36,
    rest: [9, 18],
    animSpeed: 1,
    step: steps(200, 0.4),
  },
  smiler: {
    height: 2.0,
    creep: 0.8,
    leave: 1.0,
    chase: 2.5,
    chaseChance: 0.27,
    rest: [12, 22],
    animSpeed: 1,
    step: quiet,
  },
  watcher: {
    height: 2.8,
    creep: 0.8,
    leave: 1.0,
    chase: 3.0,
    chaseChance: 0.4,
    rest: [8, 16],
    animSpeed: 1,
    step: quiet,
  },
  hound: {
    height: 0.9,
    creep: 1.0,
    leave: 1.4,
    chase: 3.2,
    chaseChance: 0.45,
    rest: [7, 14],
    animSpeed: 1,
    step: steps(300, 0.35),
  },
  skinstealer: {
    height: 2.4,
    creep: 0.9,
    leave: 1.1,
    chase: 3.4,
    chaseChance: 0.55,
    rest: [6, 12],
    animSpeed: 1,
    step: steps(150, 0.9),
  },
}

type ModelSource = { url: string; baseYaw: number; motion: Motion }

export const MODELS: Partial<Record<EntityKind, ModelSource>> = {
  clark: { url: 'assets/models/monster.glb', baseYaw: -Math.PI / 2, motion: MOTIONS.float },
  partygoer: { url: 'assets/models/partygoer.glb', baseYaw: 0, motion: MOTIONS.float },
  faceling: { url: 'assets/models/faceling.glb', baseYaw: 0, motion: MOTIONS.float },
  moth: { url: 'assets/models/moth.glb', baseYaw: 0, motion: MOTIONS.hover },
  bacteria: { url: 'assets/models/bacteria.glb', baseYaw: 0, motion: MOTIONS.float },
  hound: { url: 'assets/models/hound.glb', baseYaw: -Math.PI / 2, motion: MOTIONS.crawl },
  skinstealer: { url: 'assets/models/skinstealer.glb', baseYaw: 0, motion: MOTIONS.float },
}
