import { audio, emitter, later, placeAt, thump, tone } from './audio'

export type Surface = 'carpet' | 'concrete' | 'tile' | 'water' | 'grass'

export const FAR = 0.35

export function spot(x: number, z: number, y = 1.4, rolloff = 1.3) {
  const node = emitter(rolloff)
  placeAt(node, x, y, z)
  return node
}

export function footstep(surface: Surface, running: boolean, at?: AudioNode | null) {
  const v = running ? 1.5 : 1
  switch (surface) {
    case 'carpet':
      return thump(running ? 520 : 380, 0.28 * v, 0.16, at)
    case 'concrete':
      thump(1300, 0.3 * v, 0.09, at)
      return thump(3800, 0.1 * v, 0.03, at, 'highpass')
    case 'tile':
      thump(900, 0.22 * v, 0.08, at)
      return thump(2600, 0.16 * v, 0.04, at, 'highpass')
    case 'water':
      thump(1700, 0.22 * v, 0.25, at, 'bandpass', 0.8)
      thump(500, 0.2 * v, 0.3, at)
      return later(0.12, () => thump(2400, 0.08 * v, 0.2, at, 'bandpass', 1.2))
    case 'grass':
      thump(2800, 0.14 * v, 0.12, at, 'highpass')
      return thump(280, 0.18 * v, 0.1, at)
  }
}

export function creak(at: AudioNode | null, volume = 0.3) {
  if (!at) return
  const duration = 0.8 + Math.random() * 0.9
  const pitch = 600 + Math.random() * 500
  let t = 0
  while (t < duration) {
    const k = t / duration
    const rate = 14 + 46 * Math.sin(Math.PI * k) + Math.random() * 12
    const when = t
    later(when, () =>
      thump(
        pitch * (0.85 + 0.3 * k),
        volume * (0.6 + Math.random() * 0.5),
        0.02,
        at,
        'bandpass',
        14,
      ),
    )
    t += 1 / rate
  }
}

export function doorOpens(at: AudioNode | null) {
  creak(at, 0.35)
  later(1.4, () => {
    thump(180, 0.9, 0.5, at)
    thump(1200, 0.35, 0.1, at)
  })
}

export function knocks(at: AudioNode | null) {
  const n = 2 + Math.floor(Math.random() * 3)
  for (let i = 0; i < n; i++) later(i * 0.38, () => thump(170, 0.7, 0.18, at))
}

export function clank(at: AudioNode | null) {
  tone(523, 520, 1.4, 0.12, 'sine', at)
  tone(1311, 1305, 0.9, 0.08, 'sine', at)
  thump(2500, 0.3, 0.05, at)
}

export function drip(at: AudioNode | null) {
  tone(1500 + Math.random() * 600, 450, 0.09, 0.12, 'sine', at)
}

export function zap(at: AudioNode | null) {
  for (let i = 0; i < 4; i++)
    later(i * 0.05 + Math.random() * 0.03, () => thump(4200, 0.25, 0.04, at, 'bandpass', 4))
  tone(120, 118, 0.25, 0.12, 'square', at)
}

export function whisper(at: AudioNode | null) {
  const syllables = 5 + Math.floor(Math.random() * 6)
  for (let i = 0; i < syllables; i++)
    later(i * 0.17, () =>
      thump([700, 1150, 2400][i % 3] + Math.random() * 300, 0.06, 0.14, at, 'bandpass', 6),
    )
}

export function steps(x: number, z: number, heading: number) {
  for (let i = 0; i < 7; i++)
    later(i * 0.55, () => {
      const node = spot(x + Math.sin(heading) * i * 0.7, z + Math.cos(heading) * i * 0.7, 0.2, FAR)
      thump(320, 0.5, 0.16, node)
    })
}

export function heartbeat(volume: number) {
  const a = audio()
  if (!a) return
  thump(70, volume, 0.12, a.master)
  later(0.18, () => thump(58, volume * 0.8, 0.14, a.master))
}

export function noClip() {
  const a = audio()
  if (!a) return
  thump(5200, 0.35, 0.7, a.master, 'highpass')
  thump(900, 0.25, 0.5, a.master, 'bandpass', 0.7)
  thump(320, 0.6, 1.4, a.master)
  tone(46, 31, 1.8, 0.45, 'sine', a.master)
}

const MUSIC_BOX = [392, 349, 311, 294, 262, 233]
let nextNote = 0

export function playRadio(x: number, z: number, dt: number) {
  const a = audio()
  if (!a) return
  placeAt(a.radioPan, x, 0.3, z)
  if ((nextNote -= dt) > 0) return
  nextNote = 0.55 + Math.random() * 0.5
  const f = MUSIC_BOX[Math.floor(Math.random() * MUSIC_BOX.length)]
  tone(f, f * 0.995, 0.9, 0.22, 'triangle', a.radioOut)
}

export function ding(at: AudioNode | null) {
  tone(1318, 1316, 1.6, 0.18, 'sine', at)
  tone(1046, 1045, 1.9, 0.16, 'sine', at, 0.45)
}

export function doorSlide(at: AudioNode | null) {
  thump(700, 0.25, 0.9, at, 'bandpass', 0.6)
  later(0.85, () => thump(260, 0.35, 0.12, at))
}

export function sting(intensity: number) {
  const a = audio()
  if (!a) return
  for (const [f, type] of [
    [92.5, 'sawtooth'],
    [98, 'sawtooth'],
    [138.6, 'square'],
    [185, 'sawtooth'],
    [196, 'triangle'],
  ] as const)
    tone(f, f * 0.97, 1.6, 0.16 * intensity, type, a.master)
  thump(180, 0.7 * intensity, 0.4, a.master)
  thump(5000, 0.3 * intensity, 0.25, a.master, 'highpass')
}
