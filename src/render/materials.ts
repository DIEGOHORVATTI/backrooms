import * as THREE from 'three'
import { CEILING, CELL, MAP_SIZE } from '../config'
import { YELLOW_WALLPAPER, glow, photo, tiles, wallpaper } from './textures'

export type SurfaceSet = {
  wall: THREE.Material
  base: THREE.Material
  floor: THREE.Material
  ceil: THREE.Material
}

const carpet = (name: string) => photo(name, MAP_SIZE / 1.5, MAP_SIZE / 1.5, name.endsWith('_c'))
const ceiling = (name: string) => photo(name, MAP_SIZE / 3.6, MAP_SIZE / 3.6, name.endsWith('_c'))
const wallNormal = photo('wall_n', CELL / 1.2, CEILING / 1.2)

export const fixtureMaterials = {
  lamp: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  frame: new THREE.MeshStandardMaterial({ color: 0x9a9480, roughness: 0.6, metalness: 0.3 }),
  glow: new THREE.MeshBasicMaterial({
    map: glow(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  }),
}

export const yellowSurfaces = (): SurfaceSet => ({
  wall: new THREE.MeshStandardMaterial({
    map: wallpaper(YELLOW_WALLPAPER),
    normalMap: wallNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: photo('wall_r', 2, 2),
    roughness: 0.95,
  }),
  base: new THREE.MeshStandardMaterial({ color: 0x6b5a30, roughness: 0.8 }),
  floor: new THREE.MeshStandardMaterial({
    color: 0xe8d590,
    map: carpet('carpet_c'),
    normalMap: carpet('carpet_n'),
    roughnessMap: carpet('carpet_r'),
    roughness: 1,
  }),
  ceil: new THREE.MeshStandardMaterial({
    color: 0xe9dfb8,
    map: ceiling('ceil_c'),
    normalMap: ceiling('ceil_n'),
    roughness: 0.95,
  }),
})

const mapTiles = () => tiles(MAP_SIZE / 0.8, MAP_SIZE / 0.8)

export function tiledSurfaces(): SurfaceSet {
  const wall = new THREE.MeshStandardMaterial({
    map: tiles(CELL / 0.8, CEILING / 0.8),
    roughness: 0.25,
    metalness: 0.05,
  })
  return {
    wall,
    base: wall,
    floor: new THREE.MeshStandardMaterial({ map: mapTiles(), roughness: 0.15 }),
    ceil: new THREE.MeshStandardMaterial({ map: mapTiles(), roughness: 0.4 }),
  }
}

type CarpetedLook = {
  wallpaper: Parameters<typeof wallpaper>[0]
  carpet: number
  base: number
  ceil?: number
}

export function carpetedSurfaces(look: CarpetedLook): SurfaceSet {
  return {
    wall: new THREE.MeshStandardMaterial({
      map: wallpaper(look.wallpaper),
      normalMap: wallNormal,
      roughness: 0.9,
    }),
    base: new THREE.MeshStandardMaterial({ color: look.base, roughness: 0.6 }),
    floor: new THREE.MeshStandardMaterial({
      color: look.carpet,
      map: carpet('carpet_c'),
      normalMap: carpet('carpet_n'),
      roughness: 1,
    }),
    ceil: new THREE.MeshStandardMaterial({
      color: look.ceil ?? 0xe9dfb8,
      map: ceiling('ceil_c'),
      roughness: 0.95,
    }),
  }
}

export const water = new THREE.MeshStandardMaterial({
  color: 0x6fd0e0,
  transparent: true,
  opacity: 0.35,
  roughness: 0.03,
  metalness: 0.3,
  depthWrite: false,
})
