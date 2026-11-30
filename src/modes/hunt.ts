import * as THREE from 'three'
import { thump, tone } from '../audio/audio'
import { IS_TOUCH } from '../device'
import { session } from '../game/session'
import { here } from '../net/coop'
import * as ghosts from '../net/ghosts'
import { connected } from '../net/link'
import { player } from '../player/state'
import { CEILING } from '../config'
import { camera, scene } from '../render/renderer'
import { byId, toast } from '../ui/dom'
import { type Item, instance } from '../world/props/catalog'
import type { Mode } from './mode'
import { FAST, type Spec, clock, isSeeker, players, round, tag, timeLeft } from './round'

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

let missWait = 0
let propLeft = 0
let last: string | null = null
let own: { name: string; obj: THREE.Object3D; eye: number } | null = null
const ray = new THREE.Raycaster()
const center = new THREE.Vector2()
const key = IS_TOUCH ? 'o botão' : 'E'

export const HUNT: Spec = {
  min: 2,
  prep: HIDE_S,
  play: SEEK_S,
  over: OVER_S,
  pick: (ids) =>
    ids.toSorted(() => Math.random() - 0.5).slice(0, Math.max(1, Math.round(ids.length / 4))),
  allCaught: true,
  needSeekers: true,
  winner: () => 'hiders',
  apply: (fresh, wasSeeker) => {
    if (isSeeker()) player.disguise = null
    if (fresh) {
      player.disguise = last = null
      toast(isSeeker() ? 'VOCÊ PROCURA!' : 'ESCONDA-SE!')
    } else if (!wasSeeker && isSeeker() && round.phase === 'seek') {
      toast('VOCÊ FOI PEGO! Agora você procura.')
      thump(5000, 0.6, 0.4)
    }
  },
}

export function huntTag(who: string) {
  tone(500, 1200, 0.25, 0.08, 'square')
  toast('PEGOU!')
  tag(who)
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
  if (round.phase !== 'seek') return
  if (missWait > 0) return toast(`Espere ${Math.ceil(missWait)}s`)
  const targets = ghosts.huntTargets(here).filter((t) => !isSeeker(t.id))
  const hit = aimed([...targets.map((t) => t.obj), ...(session.stage?.props.children ?? [])])
  const found = targets.find((t) => within(hit, t.obj))
  if (found) return huntTag(found.id)
  missWait = MISS_WAIT
  thump(300, 0.5, 0.3)
  toast('ERROU! Era um móvel de verdade.')
}

function banner(left: number) {
  const seeker = isSeeker()
  const hiders = players().filter((id) => !isSeeker(id)).length
  if (round.phase === 'idle')
    return connected()
      ? 'ESCONDE-ESCONDE • esperando mais jogadores (mínimo 2)'
      : 'ESCONDE-ESCONDE • chame amigos pela porta COM AMIGO'
  if (round.phase === 'over')
    return `${round.winner === 'seekers' ? 'ACHARAM TODO MUNDO!' : 'OS ESCONDIDOS VENCERAM!'} • nova rodada em ${Math.max(0, Math.ceil(left))}`
  if (round.phase === 'hide')
    return seeker
      ? ''
      : `ESCONDA-SE! Mire num móvel e aperte ${key} para virar ele • ${clock(left)}`
  if (seeker)
    return `ACHE OS MÓVEIS ESTRANHOS • mire e aperte ${key} • faltam ${hiders} • ${clock(left)}`
  const name = player.disguise ? NAMES[player.disguise as Item] : null
  return `${name ? `VOCÊ É: ${name} (${Math.ceil(propLeft)}s)` : 'VOCÊ É GENTE! Vire um móvel'} • não deixe te acharem • ${clock(left)}`
}

export const hunt: Mode = {
  spec: HUNT,
  act: () => (isSeeker() ? seek() : disguise()),
  actLabel: () => (isSeeker() ? 'PEGAR' : 'VIRAR'),
  tick(dt, body) {
    missWait = Math.max(0, missWait - dt)
    if (player.disguise && (propLeft -= dt) <= 0) {
      player.disguise = null
      thump(900, 0.4, 0.2)
      toast('O TEMPO ACABOU! Você voltou a ser gente. Vire outro móvel!')
    }
    wearOwn()
    const left = timeLeft()
    const blind = isSeeker() && round.phase === 'hide'
    player.frozen = blind
    byId('huntBlind').classList.toggle('on', blind)
    if (blind) byId('huntCount').textContent = String(Math.max(0, Math.ceil(left)))
    body.root.visible = !player.disguise
    if (player.disguise) body.camcorder.visible = false
    return banner(left)
  },
  leave(body) {
    byId('huntBlind').classList.remove('on')
    Object.assign(player, { frozen: false, disguise: null })
    last = null
    wearOwn()
    body.root.visible = true
  },
}
