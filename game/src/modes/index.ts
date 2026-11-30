import { IS_TOUCH } from '../device'
import type { Entity } from '../entities/types'
import { session } from '../game/session'
import { catchSomeone, coopHooks } from '../net/coop'
import { net } from '../net/link'
import type { Body } from '../player/body'
import { byId } from '../ui/dom'
import { hunt } from './hunt'
import { infect } from './infect'
import type { Mode } from './mode'
import { endRound, roundTick, setupRounds } from './round'
import { setupTapes, tapes } from './tapes'

const MODES: Record<string, Mode | undefined> = { hunt, infect, tapes }

let active: Mode | null = null

export function setupModes() {
  setupRounds()
  setupTapes()
  coopHooks.caught = (who) => {
    if (!active?.caught) return false
    active.caught(who)
    return true
  }
  coopHooks.cost = (id, d) => active?.cost?.(id, d) ?? d
}

export function modeTick(dt: number, body: Body) {
  const mode = MODES[session.stage?.kind ?? ''] ?? null
  if (mode !== active) {
    active?.leave(body)
    endRound()
    active = mode
    byId('huntBar').classList.toggle('on', !!mode)
    byId('bAct').classList.remove('on')
  }
  if (!mode) return
  roundTick(mode.spec, dt)
  const text = mode.tick(dt, body)
  const bar = byId('huntBar')
  if (bar.textContent !== text) bar.textContent = text
  const label = mode.actLabel()
  const button = byId('bAct')
  button.classList.toggle('on', IS_TOUCH && !!label)
  if (label && button.textContent !== label) button.textContent = label
}

export const modeAct = () => {
  if (active && session.status === 'play') active.act()
}

export const modeEntity = (e: Entity, dt: number) => active?.entity?.(e, dt) ?? true

export function modeCatch(e: Entity, who: string | null) {
  if (!active?.monsterCatch) return catchSomeone(e, who)
  active.monsterCatch(e, who ?? net.id)
}
