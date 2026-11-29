import * as THREE from 'three'
import { smileFace } from '../render/textures'
import { KINDS } from './kinds'
import { type Animator, blankEntity } from './types'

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
  face.position.set(0, 1.75, 0.18)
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
  let t = Math.random() * 9
  const hover: Animator = {
    play: () => {},
    setSpeed: () => {},
    facing: () => 0,
    update: (dt) => {
      t += dt
      inner.position.y = 0.06 * Math.sin(t * 1.3)
      inner.rotation.z = 0.05 * Math.sin(t * 0.7)
    },
  }
  return blankEntity('smiler', KINDS.smiler, obj, inner, hover)
}
