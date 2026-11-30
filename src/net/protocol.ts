import type { Clip, EntityState } from '../entities/types'
import type { EntityKind } from '../game/levels'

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
  | { t: 'hunter'; hunter: HunterSnapshot | null }
  | { t: 'voice'; cue: 'near' | 'chase' }
  | { t: 'level'; n: number; seed: number }
  | { t: 'lobby' }
  | { t: 'door' }
  | { t: 'exit' }
  | { t: 'waiting'; left: number }
  | { t: 'caught'; who: string }
  | { t: 'end' }

export type MessageOf<T extends Message['t']> = Extract<Message, { t: T }>
