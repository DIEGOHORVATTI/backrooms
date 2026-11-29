import type { SoundProfile } from '../../audio/ambience'
import type { SurfaceSet } from '../../render/materials'
import type { FeatureName } from '../features'
import type { PropSet } from '../props/sets'
import type { FixtureStyle } from '../shell'

export type Theme = {
  fog: number
  fogDensity: number
  light: number
  sky: number
  ground: number
  ambient: number
  lampsOn: number
  props: PropSet | null
  water: boolean
  outdoor: boolean
  pipes: number
  fixture: FixtureStyle
  feature: FeatureName | null
  sound: SoundProfile
  surfaces: () => SurfaceSet
}
