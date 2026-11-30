import type { Entity } from '../entities/types'
import type { Body } from '../player/body'
import type { Spec } from './round'

export type Mode = {
  spec: Spec
  tick: (dt: number, body: Body) => string
  act: () => void
  actLabel: () => string | null
  leave: (body: Body) => void
  entity?: (e: Entity, dt: number) => boolean
  monsterCatch?: (e: Entity, who: string) => void
  caught?: (who: string) => void
  cost?: (id: string, d: number) => number
}
