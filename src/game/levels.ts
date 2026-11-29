import type { ThemeName } from '../world/themes'

export type EntityKind = 'partygoer' | 'smiler' | 'clark'

export type Level = { name: string; theme: ThemeName; entity: EntityKind | null }

export const LEVELS: readonly Level[] = [
  { name: 'NÍVEL 0', theme: 'yellow', entity: 'partygoer' },
  { name: 'NÍVEL 1 — ARMAZÉM', theme: 'concrete', entity: 'partygoer' },
  { name: 'NÍVEL 37 — POOLROOMS', theme: 'pool', entity: null },
  { name: 'NÍVEL 4 — ESCRITÓRIO VAZIO', theme: 'office', entity: 'smiler' },
  { name: 'NÍVEL VERMELHO', theme: 'red', entity: 'smiler' },
  { name: 'NÍVEL 5 — HOTEL', theme: 'hotel', entity: 'clark' },
]

export const isLastLevel = (n: number) => n >= LEVELS.length - 1
