import { elevators } from './elevator'
import { fountain } from './fountain'
import { party } from './party'
import { pits } from './pits'
import { steam } from './steam'
import type { Feature, Site } from './types'

export const FEATURES = { pits, elevators, fountain, steam, party } satisfies Record<
  string,
  (site: Site) => Feature
>

export type FeatureName = keyof typeof FEATURES
