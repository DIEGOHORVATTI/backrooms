import { type DataConnection, Peer } from 'peerjs'
import type { Message, MessageOf } from './protocol'

export type Role = 'solo' | 'host' | 'guest'
export type Status = 'off' | 'waiting' | 'connecting' | 'connected' | 'lost' | 'failed'

const PREFIX = 'backrooms-room-'

export const net = { role: 'solo' as Role, status: 'off' as Status }

let peer: Peer | null = null
let link: DataConnection | null = null
const handlers = new Map<Message['t'], (m: Message) => void>()
const statusListeners: ((s: Status) => void)[] = []

function setStatus(status: Status) {
  net.status = status
  for (const l of statusListeners) l(status)
}

export const onStatus = (listener: (s: Status) => void) => statusListeners.push(listener)

export function on<T extends Message['t']>(type: T, handler: (m: MessageOf<T>) => void) {
  handlers.set(type, handler as (m: Message) => void)
}

export function send(message: Message) {
  if (link?.open) link.send(message)
}

export const connected = () => net.status === 'connected'

function attach(conn: DataConnection) {
  link = conn
  conn.on('open', () => setStatus('connected'))
  conn.on('data', (data) => {
    const m = data as Message
    handlers.get(m.t)?.(m)
  })
  conn.on('close', () => setStatus('lost'))
  conn.on('error', () => setStatus('lost'))
}

export function newRoom() {
  return Math.random().toString(36).slice(2, 8)
}

export function host(room: string) {
  peer?.destroy()
  net.role = 'host'
  setStatus('waiting')
  peer = new Peer(PREFIX + room)
  peer.on('connection', (conn) => {
    link?.close()
    attach(conn)
  })
  peer.on('error', () => setStatus('failed'))
}

export function join(room: string) {
  peer?.destroy()
  net.role = 'guest'
  setStatus('connecting')
  peer = new Peer()
  peer.on('open', () => {
    const conn = (peer as Peer).connect(PREFIX + room, { reliable: true })
    attach(conn)
  })
  peer.on('error', () => setStatus('failed'))
}

export const roomFromUrl = () => new URLSearchParams(location.search).get('room')
