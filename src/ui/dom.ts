export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} missing from index.html`)
  return el as T
}

export type Screen = 'title' | 'invite' | 'lvlName' | 'lost' | 'end'

export function showScreen(id: Screen | null) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('on', el.id === id)
}

export const TOUCH_BUTTONS = ['bRun', 'bNv', 'bCam', 'bZoom', 'bCrouch'] as const
