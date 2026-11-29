import * as THREE from 'three'
import { DRAW_DISTANCE } from '../config'
import { SHADOWS } from '../device'
import { clamp } from '../util/math'
import { postFragment, postVertex } from './postShader'

export const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(1)
renderer.shadowMap.enabled = SHADOWS
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.shadowMap.autoUpdate = false
document.body.prepend(renderer.domElement)

export const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
export const scene = new THREE.Scene()
export const camera = new THREE.PerspectiveCamera(72, 1, 0.05, DRAW_DISTANCE)
camera.rotation.order = 'YXZ'
scene.add(camera)

export const nightLamp = new THREE.SpotLight(0xe8fff0, 30, 20, 0.42, 0.5, 1.2)
nightLamp.position.set(0, 0.08, 0)
nightLamp.target.position.set(0, 0, -1)
nightLamp.visible = false
camera.add(nightLamp, nightLamp.target)

const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 0 })

export const post = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: target.texture },
    time: { value: 0 },
    res: { value: new THREE.Vector2() },
    shock: { value: 0 },
    night: { value: 0 },
    exposure: { value: 1 },
    vhs: { value: 0 },
  },
  vertexShader: postVertex,
  fragmentShader: postFragment,
  depthTest: false,
  depthWrite: false,
})

const postScene = new THREE.Scene()
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post))
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

const resolution = { scale: 0.55, frameTime: 1 / 60, sinceAdjust: 0 }

function resize() {
  const w = innerWidth
  const h = innerHeight
  renderer.setSize(w, h)
  const s = Math.min(devicePixelRatio, 2) * resolution.scale
  target.setSize(Math.round(w * s), Math.round(h * s))
  post.uniforms.res.value.set(w * s, h * s)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
resize()

export const renderScale = () => resolution.scale

export function adaptResolution(dt: number) {
  resolution.frameTime += (dt - resolution.frameTime) * 0.05
  if ((resolution.sinceAdjust += dt) < 1.5) return
  resolution.sinceAdjust = 0
  const ft = resolution.frameTime
  const wanted =
    ft > 1 / 40 ? resolution.scale * 0.88 : ft < 1 / 58 ? resolution.scale * 1.06 : resolution.scale
  const next = clamp(wanted, 0.35, 0.75)
  if (Math.abs(next - resolution.scale) <= 0.01) return
  resolution.scale = next
  resize()
}

let frame = 0

export function renderFrame() {
  frame = (frame + 1) % 2
  if (frame === 0) renderer.shadowMap.needsUpdate = true
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  renderer.render(postScene, postCamera)
}
