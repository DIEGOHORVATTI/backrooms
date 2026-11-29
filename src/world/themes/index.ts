import type { SurfaceSet } from '../../render/materials'
import { LOWER } from './lower'
import { MIDDLE } from './middle'
import { UPPER } from './upper'

export type { Theme } from './types'

export const THEMES = { ...UPPER, ...MIDDLE, ...LOWER }

export type ThemeName = keyof typeof THEMES

const built = new Map<ThemeName, SurfaceSet>()

export function surfacesOf(name: ThemeName): SurfaceSet {
  const cached = built.get(name)
  if (cached) return cached
  const made: SurfaceSet = THEMES[name].surfaces()
  built.set(name, made)
  return made
}
