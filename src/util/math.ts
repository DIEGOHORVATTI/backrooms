export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export const damp = (rate: number, dt: number) => 1 - Math.exp(-dt * rate)

export const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

export const between = (min: number, max: number) => min + Math.random() * (max - min)

export const forwardOf = (yaw: number) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) })
