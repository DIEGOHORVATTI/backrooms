import { OMENS, type Omen } from '../audio/ambience'
import { loudness } from '../audio/audio'
import { drip, heartbeat, spot, sting, zap } from '../audio/sfx'
import { VOICES } from '../audio/voices'
import { chase, hide } from '../entities/brain'
import { roster } from '../entities/roster'
import { peekSpot } from '../entities/spots'
import { aimAt } from '../entities/target'
import { type EntityKind, LEVELS } from '../game/levels'
import { session } from '../game/session'
import { becomeProp, huntTag } from '../modes/hunt'
import { round } from '../modes/round'
import { baseOf, board, carrying } from '../modes/tapes'
import { net } from '../net/link'
import { goLevel, useDoor } from '../game/flow'
import { forcedMove } from '../player/input'
import { player } from '../player/state'
import { orbit } from './orbit'
import { renderScale } from '../render/renderer'
import type { DoorAction } from '../world/stage'

function hunter() {
  const e = session.hunter ?? roster[0]
  return e
}

function placeHunter(x: number, z: number) {
  const e = hunter()
  Object.assign(e, { x, z, path: [], state: 'stalk', timer: 30, seenFor: -99 })
  e.obj.visible = true
  e.obj.position.set(x, 0, z)
}

export function exposeTestHooks() {
  Object.assign(window, {
    backrooms: {
      getState: () => ({
        mode: session.stage?.kind,
        hunt: {
          phase: round.phase,
          seekers: [...round.seekers],
          seeker: round.seekers.has(net.id),
          disguise: player.disguise,
          id: net.id,
        },
        tapes: {
          floor: board.tapes.filter((t) => t.at === 'floor').map((t) => ({ x: t.x, z: t.z })),
          base: baseOf(net.id),
          carrying: carrying(net.id),
          score: board.scores[net.id] ?? 0,
        },
        lvl: session.level,
        seed: session.seed,
        state: session.status,
        camT: +player.cameraRaise.toFixed(2),
        camOn: player.cameraOn,
        pitch: player.pitch,
        res: +renderScale().toFixed(2),
        px: player.x,
        pz: player.z,
        monster: { x: hunter().x, z: hunter().z, state: hunter().state },
        ents: roster.map((e) => ({ name: e.kind, state: e.state, visible: e.obj.visible })),
        exit: session.stage?.exit,
      }),
      teleport: (x: number, z: number) => Object.assign(player, { x, z }),
      face: (x: number, z: number) =>
        Object.assign(player, { yaw: Math.atan2(-(x - player.x), -(z - player.z)), pitch: 0 }),
      look: (pitch: number) => Object.assign(player, { pitch }),
      monsterTo: placeHunter,
      chase: () => chase(hunter()),
      hideAll: () => roster.forEach((e) => hide(e, 999)),
      door: (action: DoorAction) => useDoor(action),
      disguise: (name: string) => becomeProp(name),
      tag: (who: string) => huntTag(who),
      jump: (n: number) => goLevel(n),
      stage: () => session.stage,
      loudness,
      sounds: () => [
        ...Object.keys(OMENS),
        ...Object.keys(VOICES).flatMap((k) => [`${k}.near`, `${k}.chase`]),
        'zap',
        'drip',
        'heartbeat',
        'sting',
      ],
      sound: (name: string) => {
        const at = spot(player.x - Math.sin(player.yaw) * 4, player.z - Math.cos(player.yaw) * 4)
        const [kind, cue] = name.split('.') as [EntityKind, 'near' | 'chase']
        if (cue) return VOICES[kind][cue](at)
        if (name === 'zap') return zap(at)
        if (name === 'drip') return drip(at)
        if (name === 'heartbeat') return heartbeat(0.7)
        if (name === 'sting') return sting(1)
        OMENS[name as Omen](player.x + 4, player.z)
      },
      orbit: (view: Partial<typeof orbit>) => Object.assign(orbit, view),
      move: (forward: number, strafe: number) => Object.assign(forcedMove, { forward, strafe }),
      showcase: (x: number, z: number) => {
        const e = hunter()
        session.hunter = null
        Object.assign(e, { x, z })
        e.obj.position.set(x, 0, z)
        e.obj.rotation.set(0, Math.atan2(player.x - x, player.z - z), 0)
        e.obj.visible = true
        e.inner.visible = true
        e.inner.rotation.y = e.anim.facing()
        e.anim.update(0.5)
      },
      active: () => LEVELS[session.level].entity,
      ladder: () => LEVELS.map((l) => l.entity),
      plan: () => session.stage?.plan,
      coop: () => ({ ...net }),
      features: () => session.stage?.featureCells ?? [],
      props: () => ({
        all:
          session.stage?.props.children.map((o) => [
            o.position.x,
            o.position.z,
            +o.position.y.toFixed(2),
            o.name,
          ]) ?? [],
      }),
      peekTest: () => {
        if (!session.stage) return null
        aimAt(player, null)
        const p = peekSpot(session.stage)
        if (!p) return null
        placeHunter(p.x, p.z)
        hunter().peek = { x: p.headX - p.x, z: p.headZ - p.z }
        return [p.x, p.z, p.headX, p.headZ].map((n) => +n.toFixed(2))
      },
    },
  })
}
