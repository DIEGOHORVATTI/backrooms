import * as THREE from 'three'
import { smileFace } from '../render/textures'

const COUNT = 9

export function skySmiles(group: THREE.Group, random: () => number) {
  const sky = new THREE.Group()
  const material = new THREE.SpriteMaterial({
    map: smileFace(),
    color: 0x0a0a0a,
    transparent: true,
    fog: false,
    depthWrite: false,
  })
  const faces = Array.from({ length: COUNT }, (_, i) => {
    const s = new THREE.Sprite(material)
    const angle = (i / COUNT) * Math.PI * 2 + random() * 0.5
    const r = 22 + random() * 8
    s.userData = { angle, r, y: 9 + random() * 7, phase: random() * 6 }
    s.scale.setScalar(2 + random() * 2.5)
    sky.add(s)
    return s
  })
  group.add(sky)
  let t = 0
  return (dt: number, px: number, pz: number) => {
    t += dt
    sky.position.set(px, 0, pz)
    for (const s of faces) {
      const { angle, r, y, phase } = s.userData
      const a = angle + t * 0.01
      s.position.set(Math.cos(a) * r, y + Math.sin(t * 0.4 + phase) * 0.6, Math.sin(a) * r)
    }
  }
}
