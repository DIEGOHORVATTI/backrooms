import * as THREE from 'three'
import { smileFace } from '../render/textures'
import { KINDS } from './kinds'
import { MOTIONS, driftAnimator } from './motion'
import { blankEntity } from './types'

export function makeSmiler() {
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.7),
    new THREE.MeshBasicMaterial({
      map: smileFace(),
      transparent: true,
      toneMapped: false,
      fog: false,
      depthWrite: false,
    }),
  )
  face.position.set(0, 1.75, 0.36)
  const shade = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 1.3, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0x050303 }),
  )
  shade.position.y = 1.15
  const inner = new THREE.Group()
  inner.add(shade, face)
  const obj = new THREE.Group()
  obj.add(inner)
  obj.visible = false
  const hover = driftAnimator(inner, MOTIONS.float, 0)
  return blankEntity('smiler', KINDS.smiler, obj, inner, hover)
}
