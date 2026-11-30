import type { Entity } from '../entities/types'
import type { Stage } from '../world/stage'

export type Status = 'title' | 'play' | 'invite' | 'loading' | 'caught' | 'waiting' | 'end'

export const session = {
  status: 'title' as Status,
  level: 0,
  seed: 0,
  stage: null as Stage | null,
  hunter: null as Entity | null,
  portalShock: 0,
  doorBusy: false,
}

export const isPlaying = () => session.status === 'play'
