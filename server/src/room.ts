import { DurableObject } from 'cloudflare:workers'
import { MAX_PLAYERS, type ServerMessage } from './protocol'
import type { Env } from './index'

type Seat = { id: string; joined: number }

export class Room extends DurableObject<Env> {
  private seats() {
    return this.ctx
      .getWebSockets()
      .map((ws) => ({ ws, seat: ws.deserializeAttachment() as Seat | null }))
      .filter((s): s is { ws: WebSocket; seat: Seat } => !!s.seat)
  }

  private host() {
    return this.seats().toSorted((a, b) => a.seat.joined - b.seat.joined)[0]?.seat.id ?? ''
  }

  private tell(ws: WebSocket, m: ServerMessage) {
    ws.send(JSON.stringify({ s: m }))
  }

  private report(code: string, mode = 'ladder') {
    const lobby = this.env.LOBBY.getByName('global')
    this.ctx.waitUntil(lobby.update({ code, players: this.seats().length, mode, open: true }))
  }

  async fetch(request: Request) {
    const code = new URL(request.url).pathname.split('/').pop() ?? ''
    const pair = new WebSocketPair()
    const [client, server] = [pair[0], pair[1]]
    this.ctx.acceptWebSocket(server, [code])
    const others = this.seats()
    if (others.length >= MAX_PLAYERS) {
      this.tell(server, { t: 'full' })
      server.close(4000, 'full')
      return new Response(null, { status: 101, webSocket: client })
    }
    const seat: Seat = { id: crypto.randomUUID().slice(0, 8), joined: Date.now() }
    server.serializeAttachment(seat)
    this.tell(server, {
      t: 'welcome',
      id: seat.id,
      host: others.length ? this.host() : seat.id,
      peers: others.map((o) => o.seat.id),
    })
    for (const o of others) this.tell(o.ws, { t: 'joined', id: seat.id })
    this.report(code)
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (typeof message !== 'string' || message.length > 16_000) return
    const seat = ws.deserializeAttachment() as Seat | null
    if (!seat) return
    const out = `{"f":"${seat.id}","m":${message}}`
    for (const o of this.seats()) if (o.ws !== ws) o.ws.send(out)
  }

  async webSocketClose(ws: WebSocket) {
    this.leave(ws)
  }

  async webSocketError(ws: WebSocket) {
    this.leave(ws)
  }

  private leave(ws: WebSocket) {
    const seat = ws.deserializeAttachment() as Seat | null
    ws.serializeAttachment(null)
    if (!seat) return
    const host = this.host()
    for (const o of this.seats()) this.tell(o.ws, { t: 'left', id: seat.id, host })
    const code = this.ctx.getTags(ws)[0]
    if (code) this.report(code)
  }
}
