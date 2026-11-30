import type { Message, MessageOf } from './protocol'

export type Role = 'solo' | 'host' | 'guest'
export type Status = 'off' | 'waiting' | 'connecting' | 'connected' | 'lost' | 'failed' | 'full'

type ServerMessage =
  | { t: 'welcome'; id: string; host: string; peers: string[] }
  | { t: 'joined'; id: string }
  | { t: 'left'; id: string; host: string }
  | { t: 'full' }

const SERVER = new URLSearchParams(location.search).get('server') ?? 'wss://rooms.horvatti.com'

export const net = {
  role: 'solo' as Role,
  status: 'off' as Status,
  id: '',
  host: '',
  room: '',
  peers: new Set<string>(),
}

let socket: WebSocket | null = null
const handlers = new Map<Message['t'], (m: Message, from: string) => void>()
const statusListeners: ((s: Status) => void)[] = []
const peerListeners: ((id: string, joined: boolean) => void)[] = []

function setStatus(status: Status) {
  net.status = status
  for (const l of statusListeners) l(status)
}

export const onStatus = (listener: (s: Status) => void) => statusListeners.push(listener)
export const onPeer = (listener: (id: string, joined: boolean) => void) =>
  peerListeners.push(listener)

export function on<T extends Message['t']>(
  type: T,
  handler: (m: MessageOf<T>, from: string) => void,
) {
  handlers.set(type, handler as (m: Message, from: string) => void)
}

export function send(message: Message) {
  if (socket?.readyState === WebSocket.OPEN && net.peers.size) socket.send(JSON.stringify(message))
}

export const connected = () => net.peers.size > 0 && socket?.readyState === WebSocket.OPEN

function setHost(host: string) {
  net.host = host
  net.role = host === net.id ? 'host' : 'guest'
}

function peer(id: string, joined: boolean) {
  if (joined) net.peers.add(id)
  else net.peers.delete(id)
  for (const l of peerListeners) l(id, joined)
}

function fromServer(m: ServerMessage) {
  if (m.t === 'welcome') {
    net.id = m.id
    setHost(m.host)
    for (const id of m.peers) peer(id, true)
    setStatus(net.peers.size ? 'connected' : 'waiting')
  } else if (m.t === 'joined') {
    peer(m.id, true)
    setStatus('connected')
  } else if (m.t === 'left') {
    peer(m.id, false)
    setHost(m.host)
    setStatus(net.peers.size ? 'connected' : 'lost')
  } else setStatus('full')
}

export function newRoom() {
  return Math.random().toString(36).slice(2, 8)
}

export function enterRoom(room: string) {
  socket?.close()
  for (const id of net.peers) peer(id, false)
  setStatus('connecting')
  net.room = room
  const ws = new WebSocket(`${SERVER}/room/${room}`)
  socket = ws
  ws.addEventListener('message', (e) => {
    const data = JSON.parse(String(e.data)) as { s?: ServerMessage; f?: string; m?: Message }
    if (data.s) fromServer(data.s)
    else if (data.m && data.f) handlers.get(data.m.t)?.(data.m, data.f)
  })
  ws.addEventListener('close', () => {
    if (socket !== ws) return
    for (const id of net.peers) peer(id, false)
    net.role = 'solo'
    if (net.status !== 'full') setStatus(net.status === 'connecting' ? 'failed' : 'lost')
  })
}

export const roomFromUrl = () => new URLSearchParams(location.search).get('room')
