import { pick, between } from '../util/math'
import { audio, level } from './audio'
import { impulse } from './sources'
import {
  FAR,
  type Surface,
  clank,
  creak,
  doorOpens,
  drip,
  heartbeat,
  knocks,
  spot,
  steps,
  whisper,
} from './sfx'

export type Omen = 'knocks' | 'steps' | 'door' | 'clank' | 'whisper' | 'creak'

export type SoundProfile = {
  floor: Surface
  hum: number
  room: number
  wind: number
  water: number
  echo: number
  wet: number
  drips: boolean
  omens: Omen[]
}

export const OMENS: Record<Omen, (x: number, z: number) => void> = {
  knocks: (x, z) => knocks(spot(x, z, 1.4, FAR)),
  steps: (x, z) => steps(x, z, Math.random() * Math.PI * 2),
  door: (x, z) => doorOpens(spot(x, z, 1.4, FAR)),
  clank: (x, z) => clank(spot(x, z, 2.4, FAR)),
  whisper: (x, z) => whisper(spot(x, z, 1.4, FAR)),
  creak: (x, z) => creak(spot(x, z, 2.2, FAR)),
}

const state = {
  profile: null as SoundProfile | null,
  gustIn: 0,
  omenIn: 12,
  dripIn: 2,
  beatIn: 0,
  tension: 0,
  dripSpots: null as { x: number; z: number }[] | null,
}

export function setDripSpots(spots: { x: number; z: number }[] | null) {
  state.dripSpots = spots
}

export function setAmbience(profile: SoundProfile) {
  state.profile = profile
  state.omenIn = between(6, 12)
  const a = audio()
  if (!a) return
  a.reverb.buffer = impulse(a.ctx, profile.echo)
  a.wet.gain.setTargetAtTime(profile.wet, a.ctx.currentTime, 0.5)
  level('hum', profile.hum, 0.5)
  level('room', profile.room, 0.5)
  level('water', profile.water, 0.8)
}

export function silence() {
  for (const c of ['hum', 'room', 'wind', 'water', 'drone', 'radioOut'] as const) level(c, 0, 0.4)
}

const around = (x: number, z: number, near: number, far: number) => {
  const a = Math.random() * Math.PI * 2
  const d = between(near, far)
  return [x + Math.cos(a) * d, z + Math.sin(a) * d] as const
}

function gusts(profile: SoundProfile, dt: number) {
  if ((state.gustIn -= dt) > 0) return
  state.gustIn = between(2, 6)
  const a = audio()
  if (!a) return
  level('wind', profile.wind * between(0.3, 1.7), 1.5)
  a.windFilter.frequency.setTargetAtTime(between(220, 760), a.ctx.currentTime, 1.5)
}

function omens(profile: SoundProfile, x: number, z: number, dt: number) {
  if ((state.omenIn -= dt) > 0 || !profile.omens.length) return
  state.omenIn = between(9, 22)
  const [ox, oz] = around(x, z, 8, 18)
  OMENS[pick(profile.omens)](ox, oz)
}

function drips(profile: SoundProfile, x: number, z: number, dt: number) {
  if (!profile.drips || (state.dripIn -= dt) > 0) return
  state.dripIn = between(0.8, 4)
  if (!state.dripSpots) return drip(spot(...around(x, z, 2, 10), 2.6))
  const near = state.dripSpots.filter((p) => Math.hypot(p.x - x, p.z - z) < 12)
  const at = near.length ? pick(near) : null
  if (at) drip(spot(at.x, at.z, 2.6))
}

function pulse(dt: number) {
  level('drone', state.tension * 0.14, 1.2)
  if (state.tension < 0.6 || (state.beatIn -= dt) > 0) return
  state.beatIn = 1.15 - 0.55 * state.tension
  heartbeat(0.55 + 0.5 * state.tension)
}

export function updateAmbience(x: number, z: number, tension: number, dt: number) {
  const { profile } = state
  if (!profile) return
  state.tension += (tension - state.tension) * Math.min(1, dt * 1.5)
  gusts(profile, dt)
  omens(profile, x, z, dt)
  drips(profile, x, z, dt)
  pulse(dt)
}

export const floorSurface = () => state.profile?.floor ?? 'carpet'

export function resumeAmbience() {
  if (state.profile) setAmbience(state.profile)
}
