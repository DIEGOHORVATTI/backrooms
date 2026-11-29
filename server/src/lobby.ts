import { DurableObject } from 'cloudflare:workers'
import type { RoomInfo } from './protocol'
import type { Env } from './index'

const STALE_MS = 10 * 60_000

export class Lobby extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(
        'CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, players INTEGER, mode TEXT, open INTEGER, seen INTEGER)',
      )
    })
  }

  update(room: RoomInfo) {
    if (room.players <= 0) {
      this.ctx.storage.sql.exec('DELETE FROM rooms WHERE code = ?', room.code)
      return
    }
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO rooms (code, players, mode, open, seen) VALUES (?, ?, ?, ?, ?)',
      room.code,
      room.players,
      room.mode,
      room.open ? 1 : 0,
      Date.now(),
    )
  }

  list(): RoomInfo[] {
    this.ctx.storage.sql.exec('DELETE FROM rooms WHERE seen < ?', Date.now() - STALE_MS)
    return this.ctx.storage.sql
      .exec<{ code: string; players: number; mode: string; open: number }>(
        'SELECT code, players, mode, open FROM rooms WHERE open = 1 ORDER BY players DESC LIMIT 50',
      )
      .toArray()
      .map((r) => Object.assign(r, { open: r.open === 1 }))
  }
}
