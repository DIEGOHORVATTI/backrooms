import { type CassetteRoom, type RoomPlayer, cassetteRooms } from '../platform/cassette'
import type { Message, MessageOf } from './protocol'

export type Role = 'solo' | 'host' | 'guest'
export type Status =
  | 'off'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'lost'
  | 'failed'
  | 'full'
  | 'locked'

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
let room: CassetteRoom | null = null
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
  if (room && net.peers.size) room.send(message)
  else if (socket?.readyState === WebSocket.OPEN && net.peers.size)
    socket.send(JSON.stringify(message))
}

export const connected = () =>
  net.peers.size > 0 && (room !== null || socket?.readyState === WebSocket.OPEN)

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

function leaveRoom() {
  socket?.close()
  socket = null
  room?.leave()
  room = null
  for (const id of net.peers) peer(id, false)
}

export function enterRoom(code: string) {
  leaveRoom()
  setStatus('connecting')
  net.room = code
  const ws = new WebSocket(`${SERVER}/room/${code}`)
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

function listen(r: CassetteRoom) {
  const mine =
    (listener: (...args: never[]) => void) =>
    (...args: never[]) =>
      room === r && listener(...args)
  r.on(
    'join',
    mine((p: RoomPlayer) => {
      peer(p.id, true)
      setStatus('connected')
    }),
  )
  r.on(
    'leave',
    mine((p: RoomPlayer) => {
      peer(p.id, false)
      setHost(r.hostPlayer.id)
      setStatus(net.peers.size ? 'connected' : 'lost')
    }),
  )
  r.on(
    'host',
    mine(() => setHost(r.hostPlayer.id)),
  )
  r.on(
    'message',
    mine((m: Message, from: RoomPlayer) => handlers.get(m.t)?.(m, from.id)),
  )
  r.on(
    'close',
    mine(() => {
      room = null
      for (const id of net.peers) peer(id, false)
      net.role = 'solo'
      setStatus('lost')
    }),
  )
}

const ROOM_ERRORS: Record<string, Status> = { full: 'full', purchase_required: 'locked' }

export async function openCassetteRoom(code: string | null) {
  leaveRoom()
  setStatus('connecting')
  net.room = ''
  const rooms = await cassetteRooms()
  if (!rooms?.available) return setStatus('failed')
  try {
    const r = code ? await rooms.join(code) : await rooms.create({ maxPlayers: 8 })
    room = r
    net.room = r.code
    net.id = r.self.id
    setHost(r.hostPlayer.id)
    for (const p of r.players) if (p.id !== net.id) peer(p.id, true)
    listen(r)
    setStatus(net.peers.size ? 'connected' : 'waiting')
  } catch (e) {
    setStatus(ROOM_ERRORS[(e as { code?: string }).code ?? ''] ?? 'failed')
  }
}

export const shareRoom = async () => (room ? room.invite() : false)
export const invitedRoom = async () => (await cassetteRooms())?.invited ?? null

export const roomFromUrl = () => new URLSearchParams(location.search).get('room')
