import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { EntityKind } from '../game/levels'
import { MODELS } from './kinds'
import { makeModelEntity } from './model'
import { makeSmiler, makeWatcher } from './smiler'
import { hide } from './brain'
import type { Entity } from './types'

const FIRST_APPEARANCE: [number, number] = [12, 22]

export const roster: Entity[] = []

export async function loadEntities() {
  const loader = new GLTFLoader()
  const loaded = await Promise.all(
    (Object.keys(MODELS) as EntityKind[]).map(async (kind) => {
      const model = MODELS[kind]
      return (
        model &&
        makeModelEntity(kind, await loader.loadAsync(model.url), model.baseYaw, model.motion)
      )
    }),
  )
  for (const e of loaded) if (e) roster.push(e)
  roster.push(makeSmiler(), makeWatcher())
}

export function activate(kind: EntityKind | null) {
  const [min, max] = FIRST_APPEARANCE
  for (const e of roster) hide(e, e.kind === kind ? min + Math.random() * (max - min) : Infinity)
  return roster.find((e) => e.kind === kind) ?? null
}
