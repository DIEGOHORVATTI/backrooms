import { sting } from '../audio/sfx'
import { thump, tone } from '../audio/audio'
import { STAMINA } from '../config'
import { hide, hound } from '../entities/brain'
import { here } from '../net/coop'
import * as ghosts from '../net/ghosts'
import { player } from '../player/state'
import { INFECTED_SUIT, dyeSuit } from '../player/suit'
import { byId, toast } from '../ui/dom'
import type { Mode } from './mode'
import { FAST, MONSTER, clock, isSeeker, players, round, tag, timeLeft } from './round'

const PREP_S = FAST ? 3 : 8
const PLAY_S = FAST ? 30 : 180
const OVER_S = FAST ? 3 : 7
const TOUCH = 1.1

let touchWait = 0
let dyed = -1

function banner(left: number) {
  const alive = players().filter((id) => !isSeeker(id)).length
  if (round.phase === 'over')
    return `${round.winner === 'seekers' ? 'TODO MUNDO FOI INFECTADO!' : 'OS SOBREVIVENTES VENCERAM!'} • nova rodada em ${Math.max(0, Math.ceil(left))}`
  if (round.phase !== 'seek')
    return `CONTÁGIO • o monstro acorda em ${Math.max(0, Math.ceil(left))}`
  if (isSeeker())
    return `VOCÊ ESTÁ INFECTADO! Encoste nos outros • faltam ${alive} • ${clock(left)}`
  return `SOBREVIVA! Quem o monstro pega vira monstro • ${alive} vivos • ${clock(left)}`
}

function spread(dt: number) {
  if (!isSeeker() || round.phase !== 'seek' || (touchWait -= dt) > 0) return
  for (const r of ghosts.remotesHere(here)) {
    if (isSeeker(r.id) || Math.hypot(r.shown.x - player.x, r.shown.z - player.z) > TOUCH) continue
    touchWait = 0.6
    tone(300, 900, 0.2, 0.08, 'sawtooth')
    toast('INFECTOU!')
    return tag(r.id)
  }
}

export const infect: Mode = {
  spec: {
    min: 1,
    prep: PREP_S,
    play: PLAY_S,
    over: OVER_S,
    pick: () => [],
    allCaught: true,
    needSeekers: false,
    winner: () => 'hiders',
    apply: (fresh, wasSeeker) => {
      if (fresh) toast('CONTÁGIO! Fuja do monstro: quem ele pega vira monstro também.')
      else if (!wasSeeker && isSeeker() && round.phase === 'seek') {
        toast('VOCÊ FOI INFECTADO! Agora encoste nos outros.')
        thump(4000, 0.7, 0.5)
        sting(1)
      }
    },
  },
  act: () => {},
  actLabel: () => null,
  tick(dt, body) {
    const sick = isSeeker()
    const want = sick ? INFECTED_SUIT : player.suit
    if (dyed !== want) {
      dyeSuit(body, want)
      dyed = want
    }
    player.suitOverride = sick ? INFECTED_SUIT : null
    if (sick) player.stamina = STAMINA
    byId('infectTint').classList.toggle('on', sick)
    spread(dt)
    return banner(timeLeft())
  },
  leave(body) {
    dyeSuit(body, player.suit)
    dyed = -1
    player.suitOverride = null
    byId('infectTint').classList.remove('on')
  },
  entity(e) {
    if (round.phase !== 'seek') {
      if (e.state !== 'hidden' || e.timer < 1e9) hide(e, Infinity)
      return false
    }
    hound(e)
    return true
  },
  monsterCatch: (_e, who) => tag(who, MONSTER),
  caught: () => {},
  cost: (id, d) => (isSeeker(id) ? Infinity : d),
}
