import type { EntityKind } from '../game/levels'
import type { KindConfig } from './types'

export const KINDS: Record<EntityKind, KindConfig> = {
  partygoer: {
    height: 2.35,
    creep: 0.5,
    leave: 0.9,
    chase: 2.0,
    chaseChance: 0.12,
    rest: [20, 40],
    animSpeed: 0.7,
    step: { freq: 260, volume: 0.5 },
  },
  smiler: {
    height: 2.0,
    creep: 0.6,
    leave: 1.0,
    chase: 2.2,
    chaseChance: 0.25,
    rest: [12, 24],
    animSpeed: 1,
    step: null,
  },
  clark: {
    height: 2.55,
    creep: 0.7,
    leave: 1.1,
    chase: 2.3,
    chaseChance: 0.35,
    rest: [14, 28],
    animSpeed: 1,
    step: { freq: 150, volume: 0.9 },
  },
}

export const MODELS: Partial<Record<EntityKind, { url: string; baseYaw: number }>> = {
  partygoer: { url: 'assets/models/partygoer.glb', baseYaw: 0 },
  clark: { url: 'assets/models/monster.glb', baseYaw: -Math.PI / 2 },
}
