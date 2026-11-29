import { EYE_HEIGHT } from '../config'

type Engine = {
  ctx: AudioContext
  master: GainNode
  noise: AudioBuffer
  hum: GainNode
  room: GainNode
  breath: GainNode
  wind: GainNode
  radioOut: GainNode
  radioPan: PannerNode
}

let engine: Engine | null = null

function brownishNoise(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = white * 0.4 + last * 3
  }
  return buffer
}

function loopedNoise(
  ctx: AudioContext,
  noise: AudioBuffer,
  freq: number,
  type: BiquadFilterType,
  volume: number,
  q = 1,
) {
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = ctx.createGain()
  gain.gain.value = volume
  src.connect(filter).connect(gain)
  src.start()
  return gain
}

function fluorescentHum(ctx: AudioContext) {
  const hum = ctx.createGain()
  hum.gain.value = 0
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 1400
  for (const [f, v] of [
    [120, 0.5],
    [240, 0.25],
    [360, 0.12],
    [480, 0.06],
  ]) {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = f + Math.random() * 0.4
    const g = ctx.createGain()
    g.gain.value = v
    osc.connect(g).connect(lowpass)
    osc.start()
  }
  lowpass.connect(hum)
  return hum
}

export function startAudio() {
  if (engine) return
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0.9
  master.connect(ctx.destination)
  const noise = brownishNoise(ctx)
  const hum = fluorescentHum(ctx)
  const room = loopedNoise(ctx, noise, 180, 'lowpass', 0)
  const breath = loopedNoise(ctx, noise, 700, 'bandpass', 0, 0.8)
  const wind = loopedNoise(ctx, noise, 380, 'lowpass', 0, 0.7)
  for (const n of [hum, room, breath, wind]) n.connect(master)
  const radioOut = ctx.createGain()
  radioOut.gain.value = 0
  const radioPan = spatial(ctx)
  radioOut.connect(radioPan).connect(master)
  loopedNoise(ctx, noise, 2500, 'bandpass', 0.18, 0.7).connect(radioOut)
  engine = { ctx, master, noise, hum, room, breath, wind, radioOut, radioPan }
}

function spatial(ctx: AudioContext) {
  return new PannerNode(ctx, {
    panningModel: 'HRTF',
    distanceModel: 'inverse',
    refDistance: 1.5,
    rolloffFactor: 1.3,
    maxDistance: 60,
  })
}

export function emitter() {
  if (!engine) return null
  const p = spatial(engine.ctx)
  p.connect(engine.master)
  return p
}

export function placeAt(node: PannerNode | null, x: number, y: number, z: number) {
  if (!node) return
  node.positionX.value = x
  node.positionY.value = y
  node.positionZ.value = z
}

export function listenFrom(x: number, z: number, yaw: number) {
  if (!engine) return
  const l = engine.ctx.listener
  l.positionX.value = x
  l.positionY.value = EYE_HEIGHT
  l.positionZ.value = z
  l.forwardX.value = -Math.sin(yaw)
  l.forwardY.value = 0
  l.forwardZ.value = -Math.cos(yaw)
  l.upX.value = 0
  l.upY.value = 1
  l.upZ.value = 0
}

export type Channel = 'hum' | 'room' | 'breath' | 'wind' | 'radioOut'

export function level(channel: Channel, value: number, smoothing = 0.2) {
  if (!engine) return
  engine[channel].gain.setTargetAtTime(value, engine.ctx.currentTime, smoothing)
}

const out = (node?: AudioNode | null) => node ?? engine?.master ?? null

export function thump(freq: number, volume: number, duration = 0.14, at?: AudioNode | null) {
  const dest = out(at)
  if (!engine || !dest) return
  const { ctx } = engine
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const g = ctx.createGain()
  src.buffer = engine.noise
  filter.type = 'lowpass'
  filter.frequency.value = freq
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  src.connect(filter).connect(g).connect(dest)
  src.start(t, Math.random() * 1.5, duration + 0.05)
}

export function tone(
  from: number,
  to: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sawtooth',
  at?: AudioNode | null,
) {
  const dest = out(at)
  if (!engine || !dest) return
  const { ctx } = engine
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.08)
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.connect(g).connect(dest)
  osc.start(t)
  osc.stop(t + duration + 0.05)
}

const MUSIC_BOX = [392, 349, 311, 294, 262, 233]
let nextNote = 0

export function playRadio(x: number, z: number, dt: number) {
  if (!engine) return
  placeAt(engine.radioPan, x, 0.3, z)
  if ((nextNote -= dt) > 0) return
  nextNote = 0.55 + Math.random() * 0.5
  const f = MUSIC_BOX[Math.floor(Math.random() * MUSIC_BOX.length)]
  tone(f, f * 0.995, 0.9, 0.22, 'triangle', engine.radioOut)
}

export function noClipSound() {
  thump(6000, 0.7, 0.6)
  tone(220, 55, 0.8, 0.25)
}
