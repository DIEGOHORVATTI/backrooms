import type { ThemeName } from '../world/themes'

export type EntityKind =
  | 'clark'
  | 'partygoer'
  | 'moth'
  | 'bacteria'
  | 'smiler'
  | 'watcher'
  | 'faceling'
  | 'hound'
  | 'skinstealer'

export type Level = { name: string; theme: ThemeName; entity: EntityKind | null }

export const LEVELS: readonly Level[] = [
  { name: 'NÍVEL 0', theme: 'yellow', entity: 'clark' },
  { name: 'NÍVEL 1 — ARMAZÉM', theme: 'concrete', entity: 'moth' },
  { name: 'NÍVEL 2 — TÚNEIS DE CANOS', theme: 'maintenance', entity: 'smiler' },
  { name: 'NÍVEL 3 — ESTAÇÃO ELÉTRICA', theme: 'electrical', entity: 'faceling' },
  { name: 'NÍVEL FUN =)', theme: 'fun', entity: 'partygoer' },
  { name: 'NÍVEL 37 — POOLROOMS', theme: 'pool', entity: null },
  { name: 'NÍVEL 4 — ESCRITÓRIO VAZIO', theme: 'office', entity: 'bacteria' },
  { name: 'NÍVEL VERMELHO', theme: 'red', entity: 'watcher' },
  { name: 'NÍVEL 94', theme: 'meadow', entity: 'hound' },
  { name: 'NÍVEL 5 — HOTEL', theme: 'hotel', entity: 'skinstealer' },
  { name: 'THE END — A BIBLIOTECA', theme: 'library', entity: null },
]

export const isLastLevel = (n: number) => n >= LEVELS.length - 1
