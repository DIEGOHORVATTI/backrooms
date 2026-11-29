import { elevators } from './elevator'
import { fountain } from './fountain'
import { pits } from './pits'
import type { Feature, Site } from './types'

export const FEATURES = { pits, elevators, fountain } satisfies Record<
  string,
  (site: Site) => Feature
>

export type FeatureName = keyof typeof FEATURES
