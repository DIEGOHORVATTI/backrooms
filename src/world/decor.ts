import * as THREE from 'three'
import { CEILING, CELL, MAP_SIZE } from '../config'

const metal = new THREE.MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.55, metalness: 0.7 })
const rust = new THREE.MeshStandardMaterial({ color: 0x5a3b2a, roughness: 0.8, metalness: 0.4 })
const darkGlass = new THREE.MeshStandardMaterial({
  color: 0x020203,
  roughness: 0.08,
  metalness: 0.6,
})
const sash = new THREE.MeshStandardMaterial({ color: 0x9a9c98, roughness: 0.6 })
const wet = new THREE.MeshStandardMaterial({
  color: 0x0c0d0e,
  roughness: 0.04,
  metalness: 0.2,
  transparent: true,
  opacity: 0.38,
  depthWrite: false,
})

function signTexture(text: string, back: string, ink: string) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 96
  const x = c.getContext('2d') as CanvasRenderingContext2D
  x.fillStyle = back
  x.fillRect(0, 0, 256, 96)
  x.fillStyle = ink
  x.font = `bold ${text.length > 5 ? 44 : 54}px Arial, sans-serif`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(text, 128, 50)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export const entrySign = () => lightSign('ENTRADA', '#0b6b2e', '#d9ffe4')
export const exitSign = () => lightSign('SAÍDA', '#8f1212', '#ffe0e0')

function lightSign(text: string, back: string, ink: string) {
  const g = new THREE.Group()
  const face = new THREE.MeshBasicMaterial({
    map: signTexture(text, back, ink),
    toneMapped: false,
  })
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), [
    sash,
    sash,
    sash,
    sash,
    face,
    sash,
  ])
  box.position.y = 0.08
  g.add(box)
  return g
}

export function blackWindow() {
  const g = new THREE.Group()
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), darkGlass)
  pane.position.z = 0.01
  g.add(pane)
  for (const [w, h, x, y] of [
    [1.22, 0.06, 0, 0.48],
    [1.22, 0.06, 0, -0.48],
    [0.06, 0.96, 0.58, 0],
    [0.06, 0.96, -0.58, 0],
    [0.04, 0.9, 0, 0],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), sash)
    bar.position.set(x, y, 0.02)
    g.add(bar)
  }
  return g
}

export function puddle() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 18), wet)
  m.rotation.x = -Math.PI / 2
  m.scale.set(0.5 + Math.random() * 0.7, 0.3 + Math.random() * 0.5, 1)
  m.position.y = 0.006
  const g = new THREE.Group()
  g.add(m)
  return g
}

export function addPipes(group: THREE.Group, random: () => number, runs: number) {
  const walls = runs > 8
  for (let i = 0; i < runs; i++) {
    const alongX = random() < 0.5
    const lane = Math.floor(random() * (MAP_SIZE / CELL)) * CELL + 0.25 + random() * 0.3
    const radius = 0.04 + random() * 0.05
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, MAP_SIZE, 10),
      random() < 0.5 ? metal : rust,
    )
    pipe.rotation.z = Math.PI / 2
    if (!alongX) pipe.rotation.y = Math.PI / 2
    const y = walls && random() < 0.6 ? 1.95 + random() * 0.5 : CEILING - 0.12 - random() * 0.15
    pipe.position.set(alongX ? MAP_SIZE / 2 : lane, y, alongX ? lane : MAP_SIZE / 2)
    group.add(pipe)
  }
}
