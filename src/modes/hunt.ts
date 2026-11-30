import * as THREE from 'three'
import { thump, tone } from '../audio/audio'
import { IS_TOUCH } from '../device'
import { session } from '../game/session'
import { runner } from '../net/coop'
import * as ghosts from '../net/ghosts'
import { connected, net, on, send } from '../net/link'
import type { Phase } from '../net/protocol'
import type { Body } from '../player/body'
import { player } from '../player/state'
import { CEILING } from '../config'
import { camera, scene } from '../render/renderer'
import { byId, toast } from '../ui/dom'
import { type Item, instance } from '../world/props/catalog'

const FAST = new URLSearchParams(location.search).get('hunt') === 'fast'
const HIDE_S = FAST ? 4 : 30
const SEEK_S = FAST ? 25 : 180
const OVER_S = FAST ? 3 : 7
const REACH = 3
const MISS_WAIT = 3
const PROP_S = FAST ? 6 : 25

const NAMES: Partial<Record<Item, string>> = {
  chair: 'CADEIRA',
  crt: 'TV VELHA',
  boxes: 'CAIXAS',
  cooler: 'BEBEDOURO',
  clothes: 'ROUPAS',
  armchair: 'POLTRONA',
  bed: 'CAMA',
  fridge: 'GELADEIRA',
  lamp: 'ABAJUR',
  shelf: 'ESTANTE',
  tv: 'TV',
  vending: 'MÁQUINA',
  sofa: 'SOFÁ',
  cabinet: 'ARMÁRIO',
  rack: 'PRATELEIRA',
}

type State = { phase: Phase; seekers: string[]; left: number; winner: string }

export const hunt = { phase: 'idle' as Phase, seekers: new Set<string>(), endsAt: 0, winner: '' }

let active = false
let missWait = 0
let propLeft = 0
let last: string | null = null
let own: { name: string; obj: THREE.Object3D; eye: number } | null = null
let sendIn = 0
const ray = new THREE.Raycaster()
const center = new THREE.Vector2()
const inHunt = (p: { mode?: string }) => p.mode === 'hunt'
const now = () => performance.now() / 1000
const key = IS_TOUCH ? 'o botão' : 'E'
const isSeeker = () => hunt.seekers.has(net.id)
const players = () => [net.id, ...ghosts.remotesHere(inHunt).map((r) => r.id)]
const leads = () => connected() && runner() === net.id

function apply(m: State) {
  const wasSeeker = isSeeker()
  const fresh = m.phase === 'hide' && hunt.phase !== 'hide'
  hunt.phase = m.phase
  hunt.seekers = new Set(m.seekers)
  hunt.endsAt = now() + m.left
  hunt.winner = m.winner
  if (isSeeker()) player.disguise = null
  if (fresh) {
    player.disguise = last = null
    toast(isSeeker() ? 'VOCÊ PROCURA!' : 'ESCONDA-SE!')
  } else if (!wasSeeker && isSeeker() && m.phase === 'seek') {
    toast('VOCÊ FOI PEGO! Agora você procura.')
    thump(5000, 0.6, 0.4)
  }
}

function broadcast(phase: Phase, seconds: number, seekers = [...hunt.seekers], winner = '') {
  const m = { phase, seekers, left: seconds, winner }
  apply(m)
  send({ t: 'hunt', ...m })
  sendIn = 1
}

function newRound(ids: string[]) {
  const shuffled = ids.toSorted(() => Math.random() - 0.5)
  broadcast('hide', HIDE_S, shuffled.slice(0, Math.max(1, Math.round(ids.length / 4))))
}

function lead(dt: number) {
  const ids = players()
  const seekers = [...hunt.seekers].filter((id) => ids.includes(id))
  const left = hunt.endsAt - now()
  if (ids.length < 2) {
    if (hunt.phase !== 'idle') broadcast('idle', 0, [])
  } else if (hunt.phase === 'idle' || (hunt.phase === 'over' && left <= 0)) newRound(ids)
  else if (hunt.phase === 'hide' && left <= 0) broadcast('seek', SEEK_S, seekers)
  else if (hunt.phase === 'seek' && ids.every((id) => seekers.includes(id)))
    broadcast('over', OVER_S, seekers, 'seekers')
  else if (hunt.phase === 'seek' && (left <= 0 || !seekers.length))
    broadcast('over', OVER_S, seekers, 'hiders')
  if ((sendIn -= dt) <= 0) broadcast(hunt.phase, Math.max(0, left), seekers, hunt.winner)
}

function tagged(by: string, who: string) {
  if (hunt.phase !== 'seek' || !hunt.seekers.has(by) || hunt.seekers.has(who)) return
  broadcast('seek', Math.max(0, hunt.endsAt - now()), [...hunt.seekers, who])
}

export function huntTag(who: string) {
  tone(500, 1200, 0.25, 0.08, 'square')
  toast('PEGOU!')
  if (leads()) tagged(net.id, who)
  else send({ t: 'tag', who })
}

export function setupHunt() {
  on('hunt', (m, from) => {
    if (from === runner() && !leads()) apply(m)
  })
  on('tag', (m, from) => leads() && tagged(from, m.who))
}

function aimed(objects: THREE.Object3D[]) {
  ray.setFromCamera(center, camera)
  ray.far = REACH
  return ray.intersectObjects(objects, true)[0]?.object ?? null
}

const within = (o: THREE.Object3D | null, root: THREE.Object3D) => {
  for (let p = o; p; p = p.parent) if (p === root) return true
  return false
}

function disguise() {
  const props = session.stage?.props
  if (!props) return
  let hit: THREE.Object3D | null = aimed(props.children)
  while (hit && hit.parent !== props) hit = hit.parent
  const name = hit?.name as Item | undefined
  if (!name || !NAMES[name]) return toast('Chegue perto de um móvel e mire nele')
  if (name === last) return toast('Vire um móvel diferente do último')
  becomeProp(name)
}

export function becomeProp(name: string) {
  player.disguise = last = name
  propLeft = PROP_S
  thump(2200, 0.25, 0.1)
  toast(`VOCÊ VIROU: ${NAMES[name as Item] ?? name}`)
}

function wearOwn() {
  if ((own?.name ?? null) !== player.disguise) {
    if (own) scene.remove(own.obj)
    own = null
    if (player.disguise) {
      const obj = instance(player.disguise as Item)
      const top = new THREE.Box3().setFromObject(obj).max.y
      own = {
        name: player.disguise,
        obj,
        eye: Math.min(CEILING - 0.25, Math.max(0.55, top + 0.25)),
      }
      scene.add(obj)
    }
  }
  player.eye = own?.eye ?? null
  if (!own) return
  own.obj.position.set(player.x, player.jumpY, player.z)
  own.obj.rotation.y = player.yaw
}

function seek() {
  if (hunt.phase !== 'seek') return
  if (missWait > 0) return toast(`Espere ${Math.ceil(missWait)}s`)
  const targets = ghosts.huntTargets(inHunt).filter((t) => !hunt.seekers.has(t.id))
  const hit = aimed([...targets.map((t) => t.obj), ...(session.stage?.props.children ?? [])])
  const found = targets.find((t) => within(hit, t.obj))
  if (found) return huntTag(found.id)
  missWait = MISS_WAIT
  thump(300, 0.5, 0.3)
  toast('ERROU! Era um móvel de verdade.')
}

export function huntAct() {
  if (!active || session.status !== 'play') return
  if (isSeeker()) seek()
  else disguise()
}

const clock = (s: number) => {
  const t = Math.max(0, Math.ceil(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

function banner(left: number) {
  const seeker = isSeeker()
  const hiders = players().filter((id) => !hunt.seekers.has(id)).length
  if (hunt.phase === 'idle')
    return connected()
      ? 'ESCONDE-ESCONDE • esperando mais jogadores (mínimo 2)'
      : 'ESCONDE-ESCONDE • chame amigos pela porta COM AMIGO'
  if (hunt.phase === 'over')
    return `${hunt.winner === 'seekers' ? 'ACHARAM TODO MUNDO!' : 'OS ESCONDIDOS VENCERAM!'} • nova rodada em ${Math.max(0, Math.ceil(left))}`
  if (hunt.phase === 'hide')
    return seeker
      ? ''
      : `ESCONDA-SE! Mire num móvel e aperte ${key} para virar ele • ${clock(left)}`
  if (seeker)
    return `ACHE OS MÓVEIS ESTRANHOS • mire e aperte ${key} • faltam ${hiders} • ${clock(left)}`
  const name = player.disguise ? NAMES[player.disguise as Item] : null
  return `${name ? `VOCÊ É: ${name} (${Math.ceil(propLeft)}s)` : 'VOCÊ É GENTE! Vire um móvel'} • não deixe te acharem • ${clock(left)}`
}

function show(visible: boolean) {
  byId('huntBar').classList.toggle('on', visible)
  byId('bAct').classList.toggle('on', visible && IS_TOUCH)
  if (!visible) byId('huntBlind').classList.remove('on')
}

export function huntTick(dt: number, body: Body) {
  if (!active) {
    active = true
    show(true)
  }
  if (leads()) lead(dt)
  else if (!connected()) hunt.phase = 'idle'
  missWait = Math.max(0, missWait - dt)
  if (player.disguise && (propLeft -= dt) <= 0) {
    player.disguise = null
    thump(900, 0.4, 0.2)
    toast('O TEMPO ACABOU! Você voltou a ser gente. Vire outro móvel!')
  }
  wearOwn()
  const left = hunt.endsAt - now()
  const blind = isSeeker() && hunt.phase === 'hide'
  player.frozen = blind
  byId('huntBlind').classList.toggle('on', blind)
  if (blind) byId('huntCount').textContent = String(Math.max(0, Math.ceil(left)))
  const text = banner(left)
  const bar = byId('huntBar')
  if (bar.textContent !== text) bar.textContent = text
  byId('bAct').textContent = isSeeker() ? 'PEGAR' : 'VIRAR'
  body.root.visible = !player.disguise
  if (player.disguise) body.camcorder.visible = false
}

export function leaveHunt(body: Body) {
  if (!active) return
  active = false
  show(false)
  Object.assign(hunt, { phase: 'idle', seekers: new Set(), endsAt: 0, winner: '' })
  Object.assign(player, { frozen: false, disguise: null })
  last = null
  wearOwn()
  body.root.visible = true
}
