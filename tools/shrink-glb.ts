import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

type View = { buffer: number; byteOffset?: number; byteLength: number }
type Image = { bufferView?: number; mimeType?: string }
type Gltf = {
  bufferViews: View[]
  buffers: { byteLength: number }[]
  images?: Image[]
  textures?: { source?: number }[]
  materials?: {
    alphaMode?: string
    pbrMetallicRoughness?: { baseColorTexture?: { index: number } }
  }[]
}

const [input, output, maxSide = '1024'] = process.argv.slice(2)
if (!input || !output) throw new Error('usage: bun tools/shrink-glb.ts in.glb out.glb [maxSide]')

const file = readFileSync(input)
const jsonLength = file.readUInt32LE(12)
const gltf: Gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString())
const binStart = 20 + jsonLength + 8
const bin = file.subarray(binStart, binStart + file.readUInt32LE(20 + jsonLength))

const keepsAlpha = new Set<number>()
for (const m of gltf.materials ?? []) {
  const tex = m.pbrMetallicRoughness?.baseColorTexture
  const source = tex && gltf.textures?.[tex.index]?.source
  if (m.alphaMode && m.alphaMode !== 'OPAQUE' && source !== undefined) keepsAlpha.add(source)
}

const work = mkdtempSync(join(tmpdir(), 'glb-'))
const replaced = new Map<number, Buffer>()
gltf.images?.forEach((img, i) => {
  if (img.bufferView === undefined) return
  const view = gltf.bufferViews[img.bufferView]
  const start = view.byteOffset ?? 0
  const src = join(work, `in${i}`)
  writeFileSync(src, bin.subarray(start, start + view.byteLength))
  const png = keepsAlpha.has(i)
  const dst = join(work, `out${i}.${png ? 'png' : 'jpg'}`)
  const scale = `scale='min(${maxSide},iw)':'min(${maxSide},ih)':force_original_aspect_ratio=decrease`
  const run = Bun.spawnSync([
    'ffmpeg',
    '-loglevel',
    'error',
    '-y',
    '-i',
    src,
    '-vf',
    scale,
    ...(png ? [] : ['-q:v', '4']),
    dst,
  ])
  if (run.exitCode !== 0) return
  const bytes = readFileSync(dst)
  if (bytes.length >= view.byteLength) return
  replaced.set(img.bufferView, bytes)
  img.mimeType = png ? 'image/png' : 'image/jpeg'
})
rmSync(work, { recursive: true })

const chunks: Buffer[] = []
let offset = 0
gltf.bufferViews.forEach((view, i) => {
  const start = view.byteOffset ?? 0
  const data = replaced.get(i) ?? bin.subarray(start, start + view.byteLength)
  const padded = Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)])
  view.byteOffset = offset
  view.byteLength = data.length
  chunks.push(padded)
  offset += padded.length
})
gltf.buffers[0].byteLength = offset

const json = Buffer.from(JSON.stringify(gltf))
const jsonChunk = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)])
const binChunk = Buffer.concat(chunks)
const header = Buffer.alloc(12)
header.write('glTF', 0)
header.writeUInt32LE(2, 4)
header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + binChunk.length, 8)
const chunkHeader = (length: number, type: string) => {
  const h = Buffer.alloc(8)
  h.writeUInt32LE(length, 0)
  h.write(type, 4)
  return h
}
writeFileSync(
  output,
  Buffer.concat([
    header,
    chunkHeader(jsonChunk.length, 'JSON'),
    jsonChunk,
    chunkHeader(binChunk.length, 'BIN\0'),
    binChunk,
  ]),
)
console.log(
  `${input} ${(file.length / 1e6).toFixed(1)} MB -> ${output} ${(Buffer.concat([binChunk]).length / 1e6).toFixed(1)} MB`,
)
