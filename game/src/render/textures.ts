import * as THREE from 'three'
import { CELL } from '../config'
import { anisotropy } from './renderer'

const loader = new THREE.TextureLoader()

function canvas(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas 2d unavailable')
  return { c, ctx }
}

function repeating(t: THREE.Texture, rx: number, ry: number, color: boolean) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = anisotropy
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}

export const photo = (name: string, rx: number, ry: number, color = false) =>
  repeating(loader.load(`assets/tex/${name}.jpg`), rx, ry, color)

export type WallpaperColors = { base: string; stripe: string; motif: string }

export const YELLOW_WALLPAPER: WallpaperColors = {
  base: '#c9b45e',
  stripe: 'rgba(140,118,40,.22)',
  motif: 'rgba(150,128,50,.30)',
}

function stripesAndDiamonds(x: CanvasRenderingContext2D, colors: WallpaperColors) {
  for (let i = 0; i < 512; i += 64) {
    x.fillStyle = colors.stripe
    x.fillRect(i + 6, 0, 3, 512)
    x.fillRect(i + 14, 0, 2, 512)
    x.fillStyle = colors.motif
    for (let y = 18; y < 512; y += 36) {
      x.beginPath()
      x.moveTo(i + 40, y)
      x.lineTo(i + 48, y + 9)
      x.lineTo(i + 40, y + 18)
      x.lineTo(i + 32, y + 9)
      x.closePath()
      x.fill()
    }
  }
}

function grime(x: CanvasRenderingContext2D) {
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '60,45,10' : '255,250,220'},${Math.random() * 0.06})`
    x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2)
  }
  const damp = x.createLinearGradient(0, 512, 0, 330)
  damp.addColorStop(0, 'rgba(70,55,15,.45)')
  damp.addColorStop(1, 'rgba(70,55,15,0)')
  x.fillStyle = damp
  x.fillRect(0, 330, 512, 182)
  for (let i = 0; i < 5; i++) {
    const sx = Math.random() * 512
    const sy = Math.random() * 300
    const stain = x.createRadialGradient(sx, sy, 0, sx, sy, 30 + Math.random() * 60)
    stain.addColorStop(0, 'rgba(110,85,25,.22)')
    stain.addColorStop(1, 'rgba(110,85,25,0)')
    x.fillStyle = stain
    x.fillRect(sx - 90, sy - 90, 180, 180)
  }
}

export function wallpaper(colors: WallpaperColors) {
  const { c, ctx } = canvas(512)
  ctx.fillStyle = colors.base
  ctx.fillRect(0, 0, 512, 512)
  stripesAndDiamonds(ctx, colors)
  grime(ctx)
  return repeating(new THREE.CanvasTexture(c), CELL / 1.6, 1, true)
}

export function tiles(rx: number, ry: number) {
  const { c, ctx } = canvas(256)
  ctx.fillStyle = '#9aa7a6'
  ctx.fillRect(0, 0, 256, 256)
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const v = (232 + Math.random() * 14) | 0
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 4})`
      ctx.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29)
    }
  return repeating(new THREE.CanvasTexture(c), rx, ry, true)
}

export function glow() {
  const { c, ctx } = canvas(128)
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,248,220,.55)')
  g.addColorStop(1, 'rgba(255,248,220,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export function smileFace() {
  const { c, ctx } = canvas(256)
  ctx.fillStyle = '#fff'
  ctx.shadowColor = '#fff'
  ctx.shadowBlur = 18
  for (const ex of [78, 178]) {
    ctx.beginPath()
    ctx.ellipse(ex, 80, 22, 13, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.moveTo(30, 135)
  ctx.quadraticCurveTo(128, 250, 226, 135)
  ctx.quadraticCurveTo(128, 185, 30, 135)
  ctx.fill()
  ctx.fillStyle = '#000'
  ctx.shadowBlur = 0
  for (let i = 0; i < 13; i++)
    ctx.fillRect(44 + i * 13.5, 140 + Math.sin((i / 12) * Math.PI) * 26, 2.5, 26)
  return new THREE.CanvasTexture(c)
}

export function concrete(rx: number, ry: number, tone: number) {
  const { c, ctx } = canvas(512)
  ctx.fillStyle = `rgb(${tone},${tone},${tone - 4})`
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 26000; i++) {
    const v = Math.random() < 0.5 ? 0 : 255
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.07})`
    ctx.fillRect(
      Math.random() * 512,
      Math.random() * 512,
      1 + Math.random() * 2,
      1 + Math.random() * 2,
    )
  }
  for (let i = 0; i < 7; i++) {
    const sx = Math.random() * 512
    const sy = Math.random() * 512
    const stain = ctx.createRadialGradient(sx, sy, 0, sx, sy, 40 + Math.random() * 90)
    stain.addColorStop(0, 'rgba(40,38,30,.22)')
    stain.addColorStop(1, 'rgba(40,38,30,0)')
    ctx.fillStyle = stain
    ctx.fillRect(sx - 130, sy - 130, 260, 260)
  }
  ctx.strokeStyle = 'rgba(0,0,0,.18)'
  ctx.lineWidth = 2
  for (const y of [0, 256]) ctx.strokeRect(1, y + 1, 510, 254)
  return repeating(new THREE.CanvasTexture(c), rx, ry, true)
}

export function paint(rx: number, ry: number, color: string) {
  const { c, ctx } = canvas(256)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  const scuff = ctx.createLinearGradient(0, 256, 0, 190)
  scuff.addColorStop(0, 'rgba(60,60,70,.25)')
  scuff.addColorStop(1, 'rgba(60,60,70,0)')
  ctx.fillStyle = scuff
  ctx.fillRect(0, 190, 256, 66)
  return repeating(new THREE.CanvasTexture(c), rx, ry, true)
}

function foliage(rx: number, ry: number, base: string, size: number, density: number) {
  const { c, ctx } = canvas(256)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < density; i++) {
    const g = 70 + Math.random() * 90
    ctx.fillStyle = `rgba(${g * 0.55},${g},${g * 0.35},${0.25 + Math.random() * 0.5})`
    ctx.beginPath()
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      size * Math.random() + 1,
      size * 0.5 * Math.random() + 1,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }
  return repeating(new THREE.CanvasTexture(c), rx, ry, true)
}

export const grass = (rx: number, ry: number) => foliage(rx, ry, '#5e7a3a', 3, 9000)

export const hedge = (rx: number, ry: number) => foliage(rx, ry, '#2f4a22', 9, 2600)

export function redEyes() {
  const { c, ctx } = canvas(256)
  ctx.fillStyle = '#ff2a10'
  ctx.shadowColor = '#ff1a00'
  ctx.shadowBlur = 24
  for (const ex of [92, 164]) {
    ctx.beginPath()
    ctx.ellipse(ex, 110, 16, 9, ex < 128 ? 0.25 : -0.25, 0, Math.PI * 2)
    ctx.fill()
  }
  return new THREE.CanvasTexture(c)
}
