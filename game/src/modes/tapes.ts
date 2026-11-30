import { thump, tone } from '../audio/audio'
import { CELL } from '../config'
import { hide, hound } from '../entities/brain'
import { session } from '../game/session'
import { runner } from '../net/coop'
import * as ghosts from '../net/ghosts'
import { net, on, send } from '../net/link'
import type { Board, TapeAct } from '../net/protocol'
import { placePlayer, player } from '../player/state'
import { toast } from '../ui/dom'
import type { Mode } from './mode'
import { FAST, clock, leads, players, round, timeLeft } from './round'
import { BASE_CELLS, BASE_COLORS } from './slots'
import { syncTapes } from './tapesView'

const PREP_S = FAST ? 3 : 6
const PLAY_S = FAST ? 40 : 480
const OVER_S = FAST ? 3 : 8
export const CARRY = 3
const PICK = 0.9
const BASE_R = 1.3
const LOCK_S = 30
const LOCK_WAIT = 90
const SEND_EVERY = 0.2

export const board: Board = { tapes: [], bases: {}, locks: {}, scores: {} }

const lockReady: Record<string, number> = {}
const waits = new Map<string, number>()
let next = 0
let sendIn = 0
let scoreIn = 1
let dirty = false

const now = () => performance.now() / 1000
const dist = (a: { x: number; z: number }) => Math.hypot(a.x - player.x, a.z - player.z)

export function baseOf(id: string) {
  const slot = board.bases[id]
  if (slot === undefined) return null
  const [cx, cz] = BASE_CELLS[slot]
  return { x: cx * CELL + CELL / 2, z: cz * CELL + CELL / 2, slot }
}

export const carrying = (id: string) =>
  board.tapes.filter((t) => t.at === 'carry' && t.owner === id).length
const colorOf = (id: string) => BASE_COLORS[board.bases[id] ?? 0][0]

function spawnTape() {
  const stage = session.stage
  if (!stage) return
  const n = stage.plan.w
  for (let tries = 0; tries < 20; tries++) {
    const cx = Math.floor(Math.random() * n)
    const cz = Math.floor(Math.random() * n)
    if (cx + cz < 2 || BASE_CELLS.some(([bx, bz]) => bx === cx && bz === cz)) continue
    const x = cx * CELL + CELL / 2 + (Math.random() - 0.5) * 1.6
    const z = cz * CELL + CELL / 2 + (Math.random() - 0.5) * 1.6
    if (stage.collision.blocked(x, z, 0.3)) continue
    board.tapes.push({ i: next++, x, z, gold: Math.random() < 0.12, at: 'floor', owner: '' })
    return
  }
}

function handle(who: string, m: TapeAct) {
  const mine = board.tapes.filter((t) => t.at === 'carry' && t.owner === who)
  if (m.a === 'pick') {
    const t = board.tapes.find((tape) => tape.i === m.i && tape.at === 'floor')
    if (!t || mine.length >= CARRY) return
    Object.assign(t, { at: 'carry', owner: who })
  } else if (m.a === 'store') for (const t of mine) t.at = 'base'
  else if (m.a === 'steal') {
    if (!m.from || m.from === who || (board.locks[m.from] ?? 0) > 0 || mine.length >= CARRY) return
    const loot = board.tapes
      .filter((t) => t.at === 'base' && t.owner === m.from)
      .toSorted((a, b) => Number(b.gold) - Number(a.gold))[0]
    if (!loot) return
    Object.assign(loot, { at: 'carry', owner: who })
  } else if (m.a === 'lock') {
    if ((lockReady[who] ?? 0) > now()) return
    board.locks[who] = LOCK_S
    lockReady[who] = now() + LOCK_WAIT
  } else if (m.a === 'drop')
    for (const t of mine)
      Object.assign(t, {
        at: 'floor',
        owner: '',
        x: (m.x ?? t.x) + (Math.random() - 0.5) * 0.8,
        z: (m.z ?? t.z) + (Math.random() - 0.5) * 0.8,
      })
  dirty = true
}

function request(m: TapeAct) {
  if (leads()) handle(net.id, m)
  else send({ t: 'tapeAct', ...m })
}

function lead(dt: number) {
  const ids = players()
  const used = new Set(Object.values(board.bases))
  for (const id of ids) {
    if (board.bases[id] !== undefined) continue
    const slot = BASE_CELLS.findIndex((_, k) => !used.has(k))
    if (slot < 0) continue
    board.bases[id] = slot
    used.add(slot)
    dirty = true
  }
  for (const t of board.tapes)
    if (t.at === 'carry' && !ids.includes(t.owner)) {
      Object.assign(t, { at: 'floor', owner: '' })
      dirty = true
    }
  if (round.phase === 'seek') {
    if (board.tapes.filter((t) => t.at === 'floor').length < 5 + 2 * ids.length) {
      spawnTape()
      dirty = true
    }
    for (const id in board.locks) board.locks[id] = Math.max(0, board.locks[id] - dt)
    if ((scoreIn -= dt) <= 0) {
      scoreIn = 1
      for (const t of board.tapes)
        if (t.at === 'base') board.scores[t.owner] = (board.scores[t.owner] ?? 0) + (t.gold ? 3 : 1)
      dirty = true
    }
  }
  sendIn -= dt
  if (sendIn <= 0 && (dirty || sendIn < -1)) {
    send({ t: 'tapes', board })
    sendIn = SEND_EVERY
    dirty = false
  }
}

const waiting = (key: string) => (waits.get(key) ?? 0) > now()
const hold = (key: string, s: number) => waits.set(key, now() + s)

function interact() {
  const mine = carrying(net.id)
  if (mine < CARRY)
    for (const t of board.tapes)
      if (t.at === 'floor' && dist(t) < PICK && !waiting(`p${t.i}`)) {
        hold(`p${t.i}`, 0.6)
        tone(700, 1400, 0.12, 0.06, 'triangle')
        request({ a: 'pick', i: t.i })
      }
  const base = baseOf(net.id)
  if (base && mine && dist(base) < BASE_R && !waiting('store')) {
    hold('store', 0.6)
    tone(500, 1000, 0.2, 0.08, 'triangle')
    toast(mine > 1 ? `${mine} FITAS GUARDADAS!` : 'FITA GUARDADA!')
    request({ a: 'store' })
  }
}

function zone() {
  for (const id of Object.keys(board.bases)) {
    const b = baseOf(id)
    if (b && dist(b) < BASE_R) return id
  }
  return null
}

function ranking() {
  return Object.entries(board.scores)
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, s], k) => `${k + 1}º ${colorOf(id)} ${s}`)
    .join('  ')
}

function banner(left: number) {
  const base = baseOf(net.id)
  const color = colorOf(net.id)
  if (round.phase === 'over') {
    const w = round.winner
    const text = w === net.id ? 'SUA BASE VENCEU!' : w ? `A BASE ${colorOf(w)} VENCEU!` : 'FIM!'
    return `${text} • nova rodada em ${Math.max(0, Math.ceil(left))}`
  }
  if (round.phase !== 'seek')
    return `FITAS • sua base é a ${color} • junte fitas e leve para lá • começa em ${Math.max(0, Math.ceil(left))}`
  const far = base ? ` (${Math.round(dist(base))} m)` : ''
  return `BASE ${color}${far} • ${board.scores[net.id] ?? 0} pts • carregando ${carrying(net.id)}/${CARRY} • ${ranking()} • ${clock(left)}`
}

function caughtHere() {
  const b = baseOf(net.id)
  if (b) placePlayer(b.x, b.z, player.yaw)
  thump(6000, 0.7, 0.5)
  toast('O MONSTRO TE PEGOU! As fitas que você carregava caíram.')
}

export function setupTapes() {
  on('tapes', (m, from) => {
    if (from === runner() && !leads()) Object.assign(board, m.board)
  })
  on('tapeAct', (m, from) => leads() && handle(from, m))
}

export const tapes: Mode = {
  spec: {
    min: 1,
    prep: PREP_S,
    play: PLAY_S,
    over: OVER_S,
    pick: () => [],
    allCaught: false,
    needSeekers: false,
    winner: () => Object.entries(board.scores).toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? '',
    apply: (fresh) => {
      if (!fresh) return
      if (leads()) Object.assign(board, { tapes: [], bases: {}, locks: {}, scores: {} })
      toast('FITAS! Leve fitas para a sua base. Douradas valem 3. Roube a base dos outros!')
    },
  },
  act() {
    const z = zone()
    if (!z || round.phase !== 'seek') return
    if (z === net.id) {
      if ((lockReady[net.id] ?? 0) > now()) return
      lockReady[net.id] = now() + LOCK_WAIT
      thump(1500, 0.5, 0.3)
      toast('BASE TRANCADA POR 30 s!')
      return request({ a: 'lock' })
    }
    if ((board.locks[z] ?? 0) > 0) return toast('ESSA BASE ESTÁ TRANCADA!')
    if (carrying(net.id) >= CARRY) return toast('Você já está carregando 3 fitas')
    tone(900, 300, 0.2, 0.08, 'square')
    toast('ROUBOU!')
    request({ a: 'steal', from: z })
  },
  actLabel() {
    const z = round.phase === 'seek' ? zone() : null
    if (!z) return null
    if (z !== net.id) return 'ROUBAR'
    return (lockReady[net.id] ?? 0) > now() ? null : 'TRANCAR'
  },
  tick(dt) {
    if (leads()) lead(dt)
    if (round.phase === 'seek' && session.status === 'play') interact()
    syncTapes(board, performance.now() / 1000)
    return banner(timeLeft())
  },
  leave() {
    Object.assign(board, { tapes: [], bases: {}, locks: {}, scores: {} })
  },
  entity(e) {
    if (round.phase !== 'seek') {
      if (e.state !== 'hidden' || e.timer < 1e9) hide(e, Infinity)
      return false
    }
    if (e.state === 'hidden' && e.timer > 1e9) e.timer = 4
    if (board.tapes.some((t) => t.at === 'carry')) hound(e)
    return true
  },
  monsterCatch(e, who) {
    const at = who === net.id ? player : ghosts.remotes.get(who)?.shown
    handle(who, { a: 'drop', x: at?.x, z: at?.z })
    hide(e, 5)
    if (who === net.id) caughtHere()
    else send({ t: 'caught', who })
  },
  caught: (who) => who === net.id && caughtHere(),
  cost: (id, d) => d - 100 * carrying(id),
}
