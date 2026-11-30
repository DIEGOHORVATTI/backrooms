export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} missing from index.html`)
  return el as T
}

export type Screen = 'title' | 'invite' | 'lvlName' | 'lost' | 'end'

export function showScreen(id: Screen | null) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('on', el.id === id)
}

export const TOUCH_BUTTONS = ['bRun', 'bNv', 'bCam', 'bAct', 'bJump'] as const

let toastTimer = 0

export function toast(text: string) {
  const el = byId('toast')
  el.textContent = text
  el.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => el.classList.remove('on'), 3200)
}
