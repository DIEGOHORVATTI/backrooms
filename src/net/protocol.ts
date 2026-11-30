import type { Clip, EntityState } from '../entities/types'
import type { EntityKind } from '../game/levels'

export type Phase = 'idle' | 'hide' | 'seek' | 'over'

export type Pose = {
  x: number
  z: number
  yaw: number
  stride: number
  speed: number
  run: number
  sideways: number
  forward: number
  raise: number
  suit?: number
  lamp?: boolean
  lift?: number
  prop?: string
  lvl?: number
  mode?: string
}

export type HunterSnapshot = {
  kind: EntityKind
  x: number
  z: number
  yaw: number
  lean: number
  state: EntityState
  visible: boolean
  seen: boolean
  clip: Clip
  pace: number
}

export type Message =
  | { t: 'pose'; pose: Pose }
  | { t: 'hunter'; lvl: number; hunter: HunterSnapshot | null }
  | { t: 'caught'; who: string }
  | { t: 'hunt'; phase: Phase; seekers: string[]; left: number; winner: string }
  | { t: 'tag'; who: string }

export type MessageOf<T extends Message['t']> = Extract<Message, { t: T }>
