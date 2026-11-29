import * as THREE from 'three'
import { thump } from '../audio/audio'

const W = 512
const H = 960
const PX_PER_M = W / 1.4
const DRAW_SECONDS = 3.6
const LABEL_SHARE = 0.22
const VOID_SECONDS = 1.2
const CHALK = 'rgba(246, 244, 232, '
const STROKE = 16

type Pt = [number, number]

function wobbly(points: Pt[], random: () => number) {
  const out: Pt[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i]
    const [bx, by] = points[i + 1]
    const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 24))
    for (let s = 0; s < steps; s++) {
      const k = s / steps
      out.push([
        ax + (bx - ax) * k + (random() - 0.5) * 5,
        ay + (by - ay) * k + (random() - 0.5) * 5,
      ])
    }
  }
  out.push(points[points.length - 1])
  return out
}

function circle(cx: number, cy: number, r: number): Pt[] {
  return Array.from({ length: 19 }, (_, i): Pt => {
    const a = (i / 18) * Math.PI * 2
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
}

function doorStrokes(random: () => number) {
  const left = W / 2 - 0.5 * PX_PER_M
  const right = W / 2 + 0.5 * PX_PER_M
  const top = H - 2.15 * PX_PER_M
  const floor = H - 6
  const outline = wobbly(
    [
      [left, floor],
      [left, top + 40],
      [left + 30, top],
      [right - 30, top],
      [right, top + 40],
      [right, floor],
    ],
    random,
  )
  const knob = wobbly(circle(right - 46, H - 1.0 * PX_PER_M, 13), random)
  return { strokes: [outline, knob], inside: { left, right, top, floor } }
}

function strokeLength(stroke: Pt[]) {
  let total = 0
  for (let i = 1; i < stroke.length; i++)
    total += Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1])
  return total
}

function chalkSegment(x: CanvasRenderingContext2D, a: Pt, b: Pt) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  for (let d = 0; d < len; d += 1.2) {
    const px = a[0] + ((b[0] - a[0]) * d) / len
    const py = a[1] + ((b[1] - a[1]) * d) / len
    for (let g = 0; g < 9; g++) {
      x.fillStyle = `${CHALK}${0.25 + Math.random() * 0.6})`
      x.fillRect(px + (Math.random() - 0.5) * STROKE, py + (Math.random() - 0.5) * STROKE, 3, 3)
    }
  }
}

function chalkText(x: CanvasRenderingContext2D, text: string, shown: number) {
  x.save()
  x.font = '900 112px "Arial Black", "Helvetica Neue", Arial, sans-serif'
  x.textAlign = 'left'
  x.textBaseline = 'middle'
  const width = x.measureText(text).width
  const scale = Math.min(1, (W - 40) / width)
  x.translate(W / 2 - (width * scale) / 2, 80)
  x.scale(scale, scale)
  x.rotate(-0.03)
  x.fillStyle = `${CHALK}0.9)`
  x.fillText(text.slice(0, shown), 0, 0)
  x.restore()
  x.save()
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1400; i++) x.fillRect(Math.random() * W, 15 + Math.random() * 130, 3, 3)
  x.restore()
}

export type ChalkDoor = {
  mesh: THREE.Group
  update: (dt: number) => void
  ready: () => boolean
}

export function chalkDoor(label: string, delay: number, random: () => number): ChalkDoor {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const width = W / PX_PER_M
  const height = H / PX_PER_M
  const drawing = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 1,
      depthWrite: false,
    }),
  )
  drawing.position.set(0, height / 2, 0.012)
  const { strokes, inside } = doorStrokes(random)
  const voidMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
  })
  const hole = new THREE.Mesh(
    new THREE.PlaneGeometry(
      (inside.right - inside.left) / PX_PER_M,
      (inside.floor - inside.top) / PX_PER_M,
    ),
    voidMaterial,
  )
  hole.position.set(0, (H - (inside.top + inside.floor) / 2) / PX_PER_M, 0.006)
  const mesh = new THREE.Group()
  mesh.add(hole, drawing)

  const lengths = strokes.map(strokeLength)
  const total = lengths.reduce((a, b) => a + b, 0)
  let t = -delay
  let drawnTo = 0
  let letters = 0
  let scratchIn = 0

  const drawUpTo = (target: number) => {
    let start = 0
    strokes.forEach((stroke, i) => {
      let run = start
      for (let p = 1; p < stroke.length; p++) {
        const seg = Math.hypot(stroke[p][0] - stroke[p - 1][0], stroke[p][1] - stroke[p - 1][1])
        if (run + seg > drawnTo && run < target) chalkSegment(ctx, stroke[p - 1], stroke[p])
        run += seg
      }
      start += lengths[i]
    })
    drawnTo = target
  }

  const update = (dt: number) => {
    t += dt
    if (t < 0) return
    const k = Math.min(1, t / DRAW_SECONDS)
    const lineShare = 1 - LABEL_SHARE
    if (drawnTo < total) {
      drawUpTo(Math.min(1, k / lineShare) * total)
      texture.needsUpdate = true
    }
    const wanted = k <= lineShare ? 0 : Math.ceil(((k - lineShare) / LABEL_SHARE) * label.length)
    if (wanted > letters) {
      letters = wanted
      chalkText(ctx, label, letters)
      texture.needsUpdate = true
    }
    if (k < 1 && (scratchIn -= dt) <= 0) {
      scratchIn = 0.05 + Math.random() * 0.05
      thump(3500 + Math.random() * 2500, 0.05, 0.05)
    }
    if (k >= 1) voidMaterial.opacity = Math.min(0.8, ((t - DRAW_SECONDS) / VOID_SECONDS) * 0.8)
  }

  return { mesh, update, ready: () => t > DRAW_SECONDS + VOID_SECONDS * 0.5 }
}
