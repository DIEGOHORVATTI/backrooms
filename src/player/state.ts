import { STAMINA } from '../config'

export const player = {
  x: 0,
  z: 0,
  vx: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  yawVelocity: 0,
  roll: 0,
  stride: 0,
  stamina: STAMINA,
  noise: 0,
  crouch: 0,
  crouchToggle: false,
  zoom: 1,
  nightShot: false,
  wantsCamera: false,
  cameraRaise: 0,
  cameraOn: false,
  suit: 0,
}

export type Player = typeof player

export function placePlayer(x: number, z: number, yaw: number) {
  Object.assign(player, {
    x,
    z,
    yaw,
    vx: 0,
    vz: 0,
    pitch: 0,
    stamina: STAMINA,
    crouch: 0,
    crouchToggle: false,
    zoom: 1,
    nightShot: false,
    wantsCamera: false,
    cameraRaise: 0,
    cameraOn: false,
  })
}

export const playerForward = () => ({ x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) })
