import * as THREE from 'three'

const W = 512
const H = 960
const PX_PER_M = W / 1.4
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

function doorStrokes(random: () => number) {
  const left = W / 2 - 0.5 * PX_PER_M
  const right = W / 2 + 0.5 * PX_PER_M
  const top = H - 2.15 * PX_PER_M
  const floor = H - 6
  const outline = wobbly(
    [
      [left, floor],
      [left, top],
      [right, top],
      [right, floor],
    ],
    random,
  )
  return { strokes: [outline] }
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

function chalkText(x: CanvasRenderingContext2D, text: string) {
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
  x.fillText(text, 0, 0)
  x.restore()
  x.save()
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1400; i++) x.fillRect(Math.random() * W, 15 + Math.random() * 130, 3, 3)
  x.restore()
}

export function chalkDoor(label: string, random: () => number) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  for (const stroke of doorStrokes(random).strokes)
    for (let p = 1; p < stroke.length; p++) chalkSegment(ctx, stroke[p - 1], stroke[p])
  chalkText(ctx, label)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const drawing = new THREE.Mesh(
    new THREE.PlaneGeometry(W / PX_PER_M, H / PX_PER_M),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 1,
      depthWrite: false,
    }),
  )
  drawing.position.set(0, H / PX_PER_M / 2, 0.012)
  return drawing
}

const NOTE_W = 1024
const NOTE_H = 900
const NOTE_PX_PER_M = NOTE_W / 2.1

export function chalkNote(title: string, lines: string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = NOTE_W
  canvas.height = NOTE_H
  const x = canvas.getContext('2d') as CanvasRenderingContext2D
  x.fillStyle = `${CHALK}0.9)`
  x.textBaseline = 'middle'
  x.strokeStyle = `${CHALK}0.7)`
  x.lineWidth = 3
  x.font = '900 150px "Arial Black", "Helvetica Neue", Arial, sans-serif'
  x.save()
  x.translate(40, 95)
  x.rotate(-0.025)
  x.fillText(title, 0, 0)
  x.restore()
  x.font = 'bold 92px "Comic Sans MS", "Chalkboard SE", "Segoe Print", sans-serif'
  lines.forEach((line, i) => {
    x.save()
    x.translate(50 + (i % 2) * 10, 275 + i * 128)
    x.rotate((i % 3) * 0.008 - 0.01)
    x.fillText(line, 0, 0)
    x.strokeText(line, 0, 0)
    x.restore()
  })
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 5000; i++) x.fillRect(Math.random() * NOTE_W, Math.random() * NOTE_H, 3, 3)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(
    new THREE.PlaneGeometry(NOTE_W / NOTE_PX_PER_M, NOTE_H / NOTE_PX_PER_M),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 1,
      depthWrite: false,
    }),
  )
}
