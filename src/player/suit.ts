import * as THREE from 'three'
import type { Body } from './body'

export const SUITS = [
  { name: 'AMARELO', color: null },
  { name: 'LARANJA', color: '#ff7a1a' },
  { name: 'VERMELHO', color: '#d8261c' },
  { name: 'AZUL', color: '#2a6cf0' },
  { name: 'VERDE', color: '#34b84a' },
  { name: 'ROXO', color: '#8a3ad8' },
  { name: 'ROSA', color: '#ff5fb0' },
  { name: 'BRANCO', color: '#f2f2f2' },
  { name: 'PRETO', color: '#2a2a2e' },
] as const

export const INFECTED_SUIT = 99
const STORE = 'backrooms-suit'

type Dye = { material: THREE.MeshStandardMaterial; source: ImageData; canvas: HTMLCanvasElement }
const dyes = new WeakMap<Body, Dye>()

function prepare(body: Body) {
  const cached = dyes.get(body)
  if (cached) return cached
  let material: THREE.MeshStandardMaterial | null = null
  body.root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) {
      material = (o.material as THREE.MeshStandardMaterial).clone()
      o.material = material
    }
  })
  const found = material as THREE.MeshStandardMaterial | null
  const image = found?.map?.image as CanvasImageSource & { width: number; height: number }
  if (!found || !image) return null
  Object.assign(found, { roughness: 0.85, metalness: 0, roughnessMap: null, metalnessMap: null })
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  ctx.drawImage(image, 0, 0)
  const map = (found.map as THREE.Texture).clone()
  map.image = canvas
  map.needsUpdate = true
  found.map = map
  const dye = {
    material: found,
    source: ctx.getImageData(0, 0, canvas.width, canvas.height),
    canvas,
  }
  dyes.set(body, dye)
  return dye
}

const isSuit = (r: number, g: number, b: number) => r > 70 && g > 55 && b < r * 0.6 && b < g * 0.7

export function dyeSuit(body: Body, index: number) {
  const dye = prepare(body)
  if (!dye) return
  const out = new ImageData(new Uint8ClampedArray(dye.source.data), dye.source.width)
  const color = index === INFECTED_SUIT ? '#8cff2e' : SUITS[index]?.color
  if (color) {
    const tint = new THREE.Color(color)
    const d = out.data
    for (let i = 0; i < d.length; i += 4) {
      if (!isSuit(d[i], d[i + 1], d[i + 2])) continue
      const light = (d[i] * 0.4 + d[i + 1] * 0.5 + d[i + 2] * 0.1) / 210
      d[i] = tint.r * 255 * light
      d[i + 1] = tint.g * 255 * light
      d[i + 2] = tint.b * 255 * light
    }
  }
  ;(dye.canvas.getContext('2d') as CanvasRenderingContext2D).putImageData(out, 0, 0)
  ;(dye.material.map as THREE.Texture).needsUpdate = true
}

export function savedSuit() {
  try {
    const n = Number(localStorage.getItem(STORE))
    return Number.isInteger(n) && n >= 0 && n < SUITS.length ? n : 0
  } catch {
    return 0
  }
}

export function saveSuit(index: number) {
  try {
    localStorage.setItem(STORE, String(index))
  } catch {}
}
