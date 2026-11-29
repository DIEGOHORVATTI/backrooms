import { player } from '../player/state'
import { camera } from '../render/renderer'

export const orbit = { on: false, dist: 2.2, side: 0, y: 1.2, lookY: 0.8 }

export function applyOrbit() {
  if (!orbit.on) return
  const fx = -Math.sin(player.yaw)
  const fz = -Math.cos(player.yaw)
  const rx = Math.cos(player.yaw)
  const rz = -Math.sin(player.yaw)
  camera.position.set(
    player.x + fx * orbit.dist + rx * orbit.side,
    orbit.y,
    player.z + fz * orbit.dist + rz * orbit.side,
  )
  camera.lookAt(player.x, orbit.lookY, player.z)
}
