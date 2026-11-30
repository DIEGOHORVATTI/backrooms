export const IS_TOUCH = matchMedia('(pointer: coarse)').matches
export const SHADOWS = new URLSearchParams(location.search).get('shadows') !== '0'
export const POOLED_LIGHTS = IS_TOUCH ? 4 : 6
