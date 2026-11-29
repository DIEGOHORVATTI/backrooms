import type { SoundProfile } from '../audio/ambience'
import type { PropSet } from './props/sets'
import type { FeatureName } from './features'
import type { FixtureStyle } from './shell'
import {
  type SurfaceSet,
  carpetedSurfaces,
  concreteSurfaces,
  meadowSurfaces,
  officeSurfaces,
  tiledSurfaces,
  yellowSurfaces,
} from '../render/materials'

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
  pipes: boolean
  fixture: FixtureStyle
  feature: FeatureName | null
  sound: SoundProfile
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
    props: 'lobby',
    water: false,
    outdoor: false,
    pipes: false,
    fixture: 'troffer',
    feature: null,
    sound: {
      floor: 'carpet',
      hum: 0.035,
      room: 0.25,
      wind: 0.03,
      water: 0,
      echo: 1.4,
      wet: 0.22,
      drips: false,
      omens: ['knocks', 'steps', 'door', 'whisper', 'creak'],
    },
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
    pipes: true,
    fixture: 'troffer',
    feature: null,
    sound: {
      floor: 'concrete',
      hum: 0.02,
      room: 0.3,
      wind: 0.09,
      water: 0,
      echo: 2.6,
      wet: 0.38,
      drips: true,
      omens: ['clank', 'steps', 'door', 'knocks'],
    },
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
    props: 'abandoned',
    water: false,
    outdoor: false,
    pipes: false,
    fixture: 'troffer',
    feature: null,
    sound: {
      floor: 'carpet',
      hum: 0.03,
      room: 0.2,
      wind: 0.02,
      water: 0,
      echo: 1.2,
      wet: 0.18,
      drips: false,
      omens: ['steps', 'door', 'knocks', 'whisper'],
    },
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
    props: 'meadow',
    water: false,
    outdoor: true,
    pipes: false,
    fixture: 'troffer',
    feature: 'fountain',
    sound: {
      floor: 'grass',
      hum: 0,
      room: 0.05,
      wind: 0.3,
      water: 0,
      echo: 0.3,
      wet: 0.05,
      drips: false,
      omens: ['whisper', 'steps', 'creak'],
    },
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
    pipes: false,
    fixture: 'troffer',
    feature: 'pits',
    sound: {
      floor: 'water',
      hum: 0.015,
      room: 0.15,
      wind: 0.02,
      water: 0.22,
      echo: 3.5,
      wet: 0.5,
      drips: true,
      omens: ['steps', 'whisper', 'clank'],
    },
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
    props: null,
    water: false,
    outdoor: false,
    pipes: false,
    fixture: 'troffer',
    feature: null,
    sound: {
      floor: 'carpet',
      hum: 0.05,
      room: 0.3,
      wind: 0.04,
      water: 0,
      echo: 1.8,
      wet: 0.3,
      drips: false,
      omens: ['knocks', 'whisper', 'door', 'creak'],
    },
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
    props: 'hotel',
    water: false,
    outdoor: false,
    pipes: false,
    fixture: 'bulb',
    feature: 'elevators',
    sound: {
      floor: 'carpet',
      hum: 0.025,
      room: 0.2,
      wind: 0.03,
      water: 0,
      echo: 1.3,
      wet: 0.2,
      drips: false,
      omens: ['door', 'knocks', 'steps', 'creak', 'whisper'],
    },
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
