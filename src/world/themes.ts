import {
  type SurfaceSet,
  carpetedSurfaces,
  concreteSurfaces,
  meadowSurfaces,
  officeSurfaces,
  tiledSurfaces,
  yellowSurfaces,
} from '../render/materials'

export type PropSet = 'office' | 'home' | 'mix' | 'storage'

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
  surfaces: () => SurfaceSet
}

export const THEMES = {
  yellow: {
    fog: 0x3a3218,
    fogDensity: 0.045,
    light: 0xfff0cf,
    sky: 0xfff1c2,
    ground: 0x5a4c22,
    ambient: 0.22,
    lampsOn: 0.88,
    props: 'mix',
    water: false,
    outdoor: false,
    surfaces: yellowSurfaces,
  },
  concrete: {
    fog: 0x16171a,
    fogDensity: 0.055,
    light: 0xdfe8ff,
    sky: 0x9aa4b4,
    ground: 0x1a1a1c,
    ambient: 0.16,
    lampsOn: 0.6,
    props: 'storage',
    water: false,
    outdoor: false,
    surfaces: concreteSurfaces,
  },
  office: {
    fog: 0x2b2e33,
    fogDensity: 0.04,
    light: 0xf4f7ff,
    sky: 0xe8eef8,
    ground: 0x3a3f46,
    ambient: 0.3,
    lampsOn: 0.7,
    props: 'office',
    water: false,
    outdoor: false,
    surfaces: officeSurfaces,
  },
  meadow: {
    fog: 0xb9c3c8,
    fogDensity: 0.028,
    light: 0xfff4dc,
    sky: 0xdfe8ee,
    ground: 0x56703a,
    ambient: 1.1,
    lampsOn: 0,
    props: null,
    water: false,
    outdoor: true,
    surfaces: meadowSurfaces,
  },
  pool: {
    fog: 0xa9c9cf,
    fogDensity: 0.03,
    light: 0xeef8ff,
    sky: 0xe8f6ff,
    ground: 0x6a8a90,
    ambient: 0.7,
    lampsOn: 1,
    props: null,
    water: true,
    outdoor: false,
    surfaces: tiledSurfaces,
  },
  red: {
    fog: 0x120302,
    fogDensity: 0.06,
    light: 0xff2a14,
    sky: 0x501010,
    ground: 0x100202,
    ambient: 0.12,
    lampsOn: 0.35,
    props: 'office',
    water: false,
    outdoor: false,
    surfaces: () =>
      carpetedSurfaces({
        wallpaper: { base: '#7a1c14', stripe: 'rgba(40,0,0,.3)', motif: 'rgba(30,0,0,.35)' },
        carpet: 0x8a2a20,
        base: 0x2a0a06,
      }),
  },
  hotel: {
    fog: 0x1a0f08,
    fogDensity: 0.05,
    light: 0xffb870,
    sky: 0xffd0a0,
    ground: 0x3a2010,
    ambient: 0.15,
    lampsOn: 0.75,
    props: 'home',
    water: false,
    outdoor: false,
    surfaces: () =>
      carpetedSurfaces({
        wallpaper: {
          base: '#5a2a22',
          stripe: 'rgba(200,160,90,.18)',
          motif: 'rgba(210,170,100,.25)',
        },
        carpet: 0x7a1a1a,
        base: 0x3a2214,
        ceil: 0x8a7a66,
      }),
  },
} satisfies Record<string, Theme>

export type ThemeName = keyof typeof THEMES

const built = new Map<ThemeName, SurfaceSet>()

export function surfacesOf(name: ThemeName): SurfaceSet {
  const cached = built.get(name)
  if (cached) return cached
  const made: SurfaceSet = THEMES[name].surfaces()
  built.set(name, made)
  return made
}
