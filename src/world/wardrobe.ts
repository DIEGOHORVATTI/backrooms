import * as THREE from 'three'

const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.75 })
const dark = new THREE.MeshStandardMaterial({ color: 0x2e1d10, roughness: 0.8 })
const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.8 })

function label(text: string) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const x = c.getContext('2d') as CanvasRenderingContext2D
  x.fillStyle = '#f4efe2'
  x.font = 'bold 40px "Courier New", monospace'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.globalAlpha = 0.85
  x.fillText(text, 128, 34)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true }),
  )
}

export function wardrobe() {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    g.add(mesh)
  }
  add(new THREE.BoxGeometry(1.1, 2.0, 0.55), wood, 0, 1.0, 0)
  add(new THREE.BoxGeometry(1.16, 0.08, 0.6), dark, 0, 2.04, 0)
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.5, 1.7, 0.03), dark, sx * 0.27, 1.0, 0.285)
    add(new THREE.SphereGeometry(0.025, 8, 6), brass, sx * 0.05, 1.05, 0.31)
  }
  const sign = label('TRAJES')
  sign.position.set(0, 2.3, 0.05)
  g.add(sign)
  return g
}
