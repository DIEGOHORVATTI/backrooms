export type Body = { x: number; z: number; yaw: number; crouch: number; noise: number }

export const target: Body & { remote: boolean } = {
  x: 0,
  z: 0,
  yaw: 0,
  crouch: 0,
  noise: 0,
  remote: false,
}

export function aimAt(who: Body, remote: boolean) {
  Object.assign(target, {
    x: who.x,
    z: who.z,
    yaw: who.yaw,
    crouch: who.crouch,
    noise: who.noise,
    remote,
  })
}

export const targetForward = () => ({ x: -Math.sin(target.yaw), z: -Math.cos(target.yaw) })
