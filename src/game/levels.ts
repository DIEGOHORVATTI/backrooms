import type { ThemeName } from '../world/themes'

export type EntityKind =
  | 'clark'
  | 'partygoer'
  | 'moth'
  | 'bacteria'
  | 'smiler'
  | 'hound'
  | 'skinstealer'

export type Level = { name: string; theme: ThemeName; entity: EntityKind | null }

export const LEVELS: readonly Level[] = [
  { name: 'NÍVEL 0', theme: 'yellow', entity: 'clark' },
  { name: 'NÍVEL 1 — ARMAZÉM', theme: 'concrete', entity: 'partygoer' },
  { name: 'NÍVEL 37 — POOLROOMS', theme: 'pool', entity: 'moth' },
  { name: 'NÍVEL 4 — ESCRITÓRIO VAZIO', theme: 'office', entity: 'bacteria' },
  { name: 'NÍVEL VERMELHO', theme: 'red', entity: 'smiler' },
  { name: 'NÍVEL 94', theme: 'meadow', entity: 'hound' },
  { name: 'NÍVEL 5 — HOTEL', theme: 'hotel', entity: 'skinstealer' },
]

export const isLastLevel = (n: number) => n >= LEVELS.length - 1
