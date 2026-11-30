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

export type Tape = {
  i: number
  x: number
  z: number
  gold: boolean
  at: 'floor' | 'carry' | 'base'
  owner: string
}

export type Board = {
  tapes: Tape[]
  bases: Record<string, number>
  locks: Record<string, number>
  scores: Record<string, number>
}

export type TapeAct = {
  a: 'pick' | 'store' | 'steal' | 'lock' | 'drop'
  i?: number
  from?: string
  x?: number
  z?: number
}

export type Message =
  | { t: 'pose'; pose: Pose }
  | { t: 'hunter'; lvl: number; hunter: HunterSnapshot | null }
  | { t: 'caught'; who: string }
  | { t: 'round'; phase: Phase; seekers: string[]; left: number; winner: string }
  | { t: 'tapes'; board: Board }
  | ({ t: 'tapeAct' } & TapeAct)
  | { t: 'tag'; who: string }

export type MessageOf<T extends Message['t']> = Extract<Message, { t: T }>
