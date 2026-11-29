import { isCode } from './protocol'
import type { Lobby } from './lobby'
import type { Room } from './room'

export { Lobby } from './lobby'
export { Room } from './room'

export type Env = {
  ROOM: DurableObjectNamespace<Room>
  LOBBY: DurableObjectNamespace<Lobby>
}

const ORIGINS = ['https://backrooms.horvatti.com', 'https://backrooms-sand.vercel.app']

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin':
    origin &&
    (ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.|100\.)/.test(origin))
      ? origin
      : ORIGINS[0],
  'Cache-Control': 'no-store',
})

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    const [, kind, code = ''] = url.pathname.split('/')
    if (kind === 'room' && isCode(code)) {
      if (request.headers.get('Upgrade') !== 'websocket')
        return new Response('expected websocket', { status: 426 })
      return env.ROOM.getByName(code).fetch(request)
    }
    if (kind === 'rooms') {
      const rooms = await env.LOBBY.getByName('global').list()
      return Response.json(rooms, { headers: cors(request.headers.get('Origin')) })
    }
    return new Response('backrooms rooms', { status: 404 })
  },
} satisfies ExportedHandler<Env>
