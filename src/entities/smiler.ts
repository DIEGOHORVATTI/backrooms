import * as THREE from 'three'
import type { EntityKind } from '../game/levels'
import { redEyes, smileFace } from '../render/textures'
import { KINDS } from './kinds'
import { MOTIONS, driftAnimator } from './motion'
import { blankEntity } from './types'

type Look = { map: THREE.Texture; radius: number; body: number; face: number }

function shadowFigure(kind: EntityKind, look: Look) {
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.7),
    new THREE.MeshBasicMaterial({
      map: look.map,
      transparent: true,
      toneMapped: false,
      fog: false,
      depthWrite: false,
    }),
  )
  face.position.set(0, look.face, look.radius + 0.04)
  const shade = new THREE.Mesh(
    new THREE.CapsuleGeometry(look.radius, look.body, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0x050303 }),
  )
  shade.position.y = look.body / 2 + look.radius + 0.18
  const inner = new THREE.Group()
  inner.add(shade, face)
  const obj = new THREE.Group()
  obj.add(inner)
  obj.visible = false
  return blankEntity(kind, KINDS[kind], obj, inner, driftAnimator(inner, MOTIONS.float, 0))
}

export const makeSmiler = () =>
  shadowFigure('smiler', { map: smileFace(), radius: 0.32, body: 1.3, face: 1.75 })

export const makeWatcher = () =>
  shadowFigure('watcher', { map: redEyes(), radius: 0.22, body: 2.1, face: 2.45 })
