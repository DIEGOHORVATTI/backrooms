import { here, runner } from '../net/coop'
import * as ghosts from '../net/ghosts'
import { connected, net, on, send } from '../net/link'
import type { Phase } from '../net/protocol'

export type Spec = {
  min: number
  prep: number
  play: number
  over: number
  pick: (ids: string[]) => string[]
  allCaught: boolean
  needSeekers: boolean
  winner: () => string
  apply: (fresh: boolean, wasSeeker: boolean) => void
}

type State = { phase: Phase; seekers: string[]; left: number; winner: string }

export const MONSTER = 'monster'
export const FAST = new URLSearchParams(location.search).get('hunt') === 'fast'

export const round = { phase: 'idle' as Phase, seekers: new Set<string>(), endsAt: 0, winner: '' }

let spec: Spec | null = null
let sendIn = 0

const now = () => performance.now() / 1000
export const timeLeft = () => round.endsAt - now()
export const isSeeker = (id = net.id) => round.seekers.has(id)
export const players = () => [net.id, ...ghosts.remotesHere(here).map((r) => r.id)]
export const leads = () => !connected() || runner() === net.id

function apply(m: State) {
  const wasSeeker = isSeeker()
  const fresh = m.phase === 'hide' && round.phase !== 'hide'
  round.phase = m.phase
  round.seekers = new Set(m.seekers)
  round.endsAt = now() + m.left
  round.winner = m.winner
  spec?.apply(fresh, wasSeeker)
}

function broadcast(phase: Phase, seconds: number, seekers = [...round.seekers], winner = '') {
  const m = { phase, seekers, left: seconds, winner }
  apply(m)
  send({ t: 'round', ...m })
  sendIn = 1
}

function lead(s: Spec, dt: number) {
  const ids = players()
  const seekers = [...round.seekers].filter((id) => ids.includes(id))
  const left = timeLeft()
  const { phase } = round
  if (ids.length < s.min) {
    if (phase !== 'idle') broadcast('idle', 0, [])
  } else if (phase === 'idle' || (phase === 'over' && left <= 0))
    broadcast('hide', s.prep, s.pick(ids))
  else if (phase === 'hide' && left <= 0) broadcast('seek', s.play, seekers)
  else if (phase === 'seek' && s.allCaught && ids.every((id) => seekers.includes(id)))
    broadcast('over', s.over, seekers, 'seekers')
  else if (phase === 'seek' && (left <= 0 || (s.needSeekers && !seekers.length)))
    broadcast('over', s.over, seekers, s.winner())
  if ((sendIn -= dt) <= 0) broadcast(round.phase, Math.max(0, timeLeft()), seekers, round.winner)
}

function tagged(by: string, who: string) {
  if (round.phase !== 'seek' || round.seekers.has(who)) return
  if (by !== MONSTER && !round.seekers.has(by)) return
  broadcast('seek', Math.max(0, timeLeft()), [...round.seekers, who])
}

export function tag(who: string, by = net.id) {
  if (leads()) tagged(by, who)
  else send({ t: 'tag', who })
}

export function setupRounds() {
  on('round', (m, from) => {
    if (spec && from === runner() && !leads()) apply(m)
  })
  on('tag', (m, from) => leads() && tagged(from, m.who))
}

export function roundTick(s: Spec, dt: number) {
  if (spec !== s) {
    spec = s
    Object.assign(round, { phase: 'idle', seekers: new Set(), endsAt: 0, winner: '' })
  }
  if (leads()) lead(s, dt)
}

export function endRound() {
  spec = null
  Object.assign(round, { phase: 'idle', seekers: new Set(), endsAt: 0, winner: '' })
}

export const clock = (s: number) => {
  const t = Math.max(0, Math.ceil(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
