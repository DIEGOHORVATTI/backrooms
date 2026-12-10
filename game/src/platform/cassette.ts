export type RoomPlayer = { id: string }
export type CassetteRoom = {
  code: string
  self: RoomPlayer
  hostPlayer: RoomPlayer
  players: RoomPlayer[]
  send(message: unknown): void
  on(event: string, listener: (...args: never[]) => void): void
  invite(): Promise<boolean>
  leave(): void
}
type Rooms = {
  available: boolean
  invited: string | null
  create(options: { maxPlayers: number }): Promise<CassetteRoom>
  join(code: string): Promise<CassetteRoom>
}
type Client = { rooms: Rooms; requireLicense(options: { demoEnd: boolean }): Promise<boolean> }
type Sdk = { ready: Promise<unknown>; started(): void; init(): Promise<Client> }

const sdk = (window as { Cassette?: Sdk }).Cassette
const client = sdk?.init()

export const onCassette = Boolean(sdk)
export const platformReady = sdk ? sdk.ready : Promise.resolve()
export const shown = () => void platformReady.then(() => sdk?.started())
export const ownsFullGame = async () => !client || (await client).requireLicense({ demoEnd: true })
export const cassetteRooms = async () => (await client)?.rooms ?? null
