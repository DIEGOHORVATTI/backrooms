import { chase, hide } from '../entities/brain'
import { roster } from '../entities/roster'
import { peekSpot } from '../entities/spots'
import { LEVELS } from '../game/levels'
import { session } from '../game/session'
import { goLevel, useDoor } from '../game/flow'
import { player } from '../player/state'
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
        lvl: session.level,
        state: session.status,
        crouch: +player.crouch.toFixed(2),
        camT: +player.cameraRaise.toFixed(2),
        camOn: player.cameraOn,
        zoom: player.zoom,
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
      jump: (n: number) => goLevel(n),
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
        const p = peekSpot(session.stage)
        if (!p) return null
        placeHunter(p.x, p.z)
        hunter().peek = { x: p.headX - p.x, z: p.headZ - p.z }
        return [p.x, p.z, p.headX, p.headZ].map((n) => +n.toFixed(2))
      },
    },
  })
}
