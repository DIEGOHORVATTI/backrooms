export const MAX_PLAYERS = 8

export type RoomInfo = { code: string; players: number; mode: string; open: boolean }

export type ServerMessage =
  | { t: 'welcome'; id: string; host: string; peers: string[] }
  | { t: 'joined'; id: string }
  | { t: 'left'; id: string; host: string }
  | { t: 'full' }

export const isCode = (code: string) => /^[a-z0-9]{4,12}$/.test(code)
