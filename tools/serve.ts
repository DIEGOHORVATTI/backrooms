const port = Number(process.argv[2] ?? 8780)
const root = new URL('..', import.meta.url).pathname

Bun.serve({
  port,
  hostname: '0.0.0.0',
  async fetch(req) {
    const path = decodeURIComponent(new URL(req.url).pathname)
    const file = Bun.file(`${root}${path.endsWith('/') ? `${path}index.html` : path}`)
    if (path.includes('..') || !(await file.exists()))
      return new Response('not found', { status: 404 })
    return new Response(file, { headers: { 'Cache-Control': 'no-store' } })
  },
})

console.log(`backrooms on http://0.0.0.0:${port}`)
