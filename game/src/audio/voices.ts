import type { EntityKind } from '../game/levels'
import { later, thump, tone } from './audio'
import { whisper } from './sfx'

type Voice = {
  near: (at: AudioNode | null) => void
  chase: (at: AudioNode | null) => void
  move?: (at: AudioNode | null) => void
}

const repeat = (n: number, gap: number, play: (i: number) => void) => {
  for (let i = 0; i < n; i++) later(i * gap, () => play(i))
}

const giggle = (at: AudioNode | null, loud: number) =>
  repeat(5, 0.12, (i) => tone(620 + (i % 2) * 180, 560, 0.09, 0.07 * loud, 'square', at))

const flutter = (at: AudioNode | null, loud: number) =>
  repeat(14, 0.035, () => thump(260, 0.18 * loud, 0.03, at, 'bandpass', 2))

const clicks = (at: AudioNode | null, n: number) =>
  repeat(n, 0.07, () => later(Math.random() * 0.05, () => thump(5200, 0.18, 0.012, at, 'highpass')))

const pant = (at: AudioNode | null) =>
  repeat(6, 0.28, () => thump(1300, 0.16, 0.12, at, 'bandpass', 1.5))

export const VOICES: Record<EntityKind, Voice> = {
  clark: {
    near: (at) => {
      tone(82, 64, 1.8, 0.2, 'sawtooth', at)
      thump(320, 0.18, 1.2, at)
    },
    chase: (at) => {
      tone(115, 45, 1.5, 0.9, 'sawtooth', at)
      thump(800, 0.5, 0.8, at)
    },
  },
  partygoer: {
    near: (at) => giggle(at, 1),
    chase: (at) => {
      giggle(at, 2.2)
      tone(400, 950, 1.1, 0.29, 'square', at, 0.6)
    },
  },
  faceling: {
    near: (at) => tone(180, 150, 1.4, 0.12, 'triangle', at),
    chase: (at) => {
      tone(220, 90, 1.2, 0.5, 'sawtooth', at)
      repeat(3, 0.25, () => thump(700, 0.3, 0.1, at))
    },
  },
  moth: {
    near: (at) => flutter(at, 1),
    chase: (at) => {
      flutter(at, 2)
      tone(2100, 1500, 0.8, 0.24, 'sine', at)
    },
    move: (at) => flutter(at, 0.7),
  },
  bacteria: {
    near: (at) => clicks(at, 10),
    chase: (at) => {
      clicks(at, 16)
      tone(900, 1400, 1.2, 0.35, 'sawtooth', at)
    },
  },
  smiler: {
    near: whisper,
    chase: (at) => {
      whisper(at)
      repeat(4, 0.2, (i) => tone(210 - i * 20, 150, 0.18, 0.32, 'square', at))
    },
  },
  watcher: {
    near: (at) => tone(48, 44, 2.4, 0.3, 'sine', at),
    chase: (at) => {
      tone(60, 38, 1.6, 0.8, 'sawtooth', at)
      repeat(3, 0.35, () => thump(180, 0.5, 0.25, at))
    },
  },
  hound: {
    near: pant,
    chase: (at) => {
      tone(150, 105, 0.9, 0.72, 'sawtooth', at)
      later(0.9, () => thump(520, 0.6, 0.15, at))
      later(1.2, () => thump(520, 0.6, 0.15, at))
    },
  },
  skinstealer: {
    near: (at) => {
      thump(600, 0.2, 1.4, at, 'bandpass', 2)
      tone(140, 120, 1.2, 0.1, 'sawtooth', at)
    },
    chase: (at) => {
      tone(600, 1800, 1.0, 0.72, 'sawtooth', at)
      tone(900, 2400, 0.8, 0.4, 'square', at, 0.1)
    },
  },
}
