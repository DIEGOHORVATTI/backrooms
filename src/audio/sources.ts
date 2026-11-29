export function brownishNoise(ctx: AudioContext) {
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

export function impulse(ctx: AudioContext, seconds: number) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
  }
  return buffer
}

export function loopedNoise(
  ctx: AudioContext,
  noise: AudioBuffer,
  freq: number,
  type: BiquadFilterType,
  q = 1,
) {
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  src.playbackRate.value = 0.8 + Math.random() * 0.4
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = ctx.createGain()
  gain.gain.value = 0
  src.connect(filter).connect(gain)
  src.start()
  return { gain, filter }
}

export function fluorescentHum(ctx: AudioContext) {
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

export function suspenseDrone(ctx: AudioContext) {
  const drone = ctx.createGain()
  drone.gain.value = 0
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 420
  for (const [f, type, v] of [
    [55, 'sawtooth', 0.35],
    [55.6, 'sawtooth', 0.35],
    [82.4, 'triangle', 0.25],
    [233.1, 'sine', 0.08],
    [246.9, 'sine', 0.08],
  ] as const) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = f
    const g = ctx.createGain()
    g.gain.value = v
    osc.connect(g).connect(lowpass)
    osc.start()
  }
  lowpass.connect(drone)
  return drone
}
