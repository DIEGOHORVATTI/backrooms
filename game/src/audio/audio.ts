import { EYE_HEIGHT } from '../config'

import { brownishNoise, fluorescentHum, impulse, loopedNoise, suspenseDrone } from './sources'
export type Engine = {
  ctx: AudioContext
  master: GainNode
  meter: AnalyserNode
  bus: GainNode
  wet: GainNode
  reverb: ConvolverNode
  noise: AudioBuffer
  hum: GainNode
  room: GainNode
  breath: GainNode
  wind: GainNode
  windFilter: BiquadFilterNode
  water: GainNode
  drone: GainNode
  radioOut: GainNode
  radioPan: PannerNode
}

let engine: Engine | null = null

export const audio = () => engine

export function startAudio() {
  if (engine) return
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0.9
  master.connect(ctx.destination)
  const meter = ctx.createAnalyser()
  meter.fftSize = 2048
  master.connect(meter)
  const bus = ctx.createGain()
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse(ctx, 1.6)
  const wet = ctx.createGain()
  wet.gain.value = 0.25
  bus.connect(master)
  bus.connect(reverb).connect(wet).connect(master)
  const noise = brownishNoise(ctx)
  const hum = fluorescentHum(ctx)
  const room = loopedNoise(ctx, noise, 180, 'lowpass')
  const breath = loopedNoise(ctx, noise, 700, 'bandpass', 0.8)
  const wind = loopedNoise(ctx, noise, 380, 'lowpass', 0.7)
  const water = loopedNoise(ctx, noise, 650, 'bandpass', 1.4)
  const drone = suspenseDrone(ctx)
  for (const n of [hum, room.gain, wind.gain, water.gain, drone]) n.connect(bus)
  breath.gain.connect(master)
  const radioOut = ctx.createGain()
  radioOut.gain.value = 0
  const radioPan = spatialNode(ctx)
  radioOut.connect(radioPan).connect(bus)
  const radioStatic = loopedNoise(ctx, noise, 2500, 'bandpass', 0.7)
  radioStatic.gain.gain.value = 0.18
  radioStatic.gain.connect(radioOut)
  engine = {
    ctx,
    master,
    meter,
    bus,
    wet,
    reverb,
    noise,
    hum,
    room: room.gain,
    breath: breath.gain,
    wind: wind.gain,
    windFilter: wind.filter,
    water: water.gain,
    drone,
    radioOut,
    radioPan,
  }
}

function spatialNode(ctx: AudioContext, rolloff = 1.3) {
  return new PannerNode(ctx, {
    panningModel: 'HRTF',
    distanceModel: 'inverse',
    refDistance: 1.5,
    rolloffFactor: rolloff,
    maxDistance: 60,
  })
}

export function emitter(rolloff = 1.3) {
  if (!engine) return null
  const p = spatialNode(engine.ctx, rolloff)
  p.connect(engine.bus)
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

export type Channel = 'hum' | 'room' | 'breath' | 'wind' | 'water' | 'drone' | 'radioOut'

export function level(channel: Channel, value: number, smoothing = 0.2) {
  if (!engine) return
  engine[channel].gain.setTargetAtTime(value, engine.ctx.currentTime, smoothing)
}

export const output = (node?: AudioNode | null) => node ?? engine?.bus ?? null

export function thump(
  freq: number,
  volume: number,
  duration = 0.14,
  at?: AudioNode | null,
  type: BiquadFilterType = 'lowpass',
  q = 1,
) {
  const dest = output(at)
  if (!engine || !dest) return
  const { ctx } = engine
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const g = ctx.createGain()
  src.buffer = engine.noise
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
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
  delay = 0,
) {
  const dest = output(at)
  if (!engine || !dest) return
  const { ctx } = engine
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.08, duration / 3))
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.connect(g).connect(dest)
  osc.start(t)
  osc.stop(t + duration + 0.05)
}

export function later(seconds: number, play: () => void) {
  setTimeout(play, seconds * 1000)
}

export function loudness() {
  if (!engine) return { rms: 0, peak: 0 }
  const data = new Float32Array(engine.meter.fftSize)
  engine.meter.getFloatTimeDomainData(data)
  let sum = 0
  let peak = 0
  for (const v of data) {
    sum += v * v
    peak = Math.max(peak, Math.abs(v))
  }
  return { rms: Math.sqrt(sum / data.length), peak }
}

export function loopAt(x: number, z: number, freq: number, q: number, volume: number) {
  if (!engine) return () => {}
  const { ctx } = engine
  const src = ctx.createBufferSource()
  src.buffer = engine.noise
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = ctx.createGain()
  gain.gain.value = volume
  const pan = emitter(0.6)
  placeAt(pan, x, 0.6, z)
  src
    .connect(filter)
    .connect(gain)
    .connect(pan ?? engine.bus)
  src.start()
  return () => src.stop()
}
