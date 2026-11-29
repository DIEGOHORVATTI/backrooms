import { launch } from 'puppeteer-core'

const root = new URL('..', import.meta.url).pathname

const draw = (size: number, safe: number) => `{
const c = document.createElement('canvas')
c.width = c.height = ${size}
const x = c.getContext('2d')
x.fillStyle = '#000'
x.fillRect(0, 0, ${size}, ${size})
const k = ${(size * safe) / 256}
x.translate(${(size * (1 - safe)) / 2}, ${(size * (1 - safe)) / 2 + size * safe * 0.06})
x.scale(k, k)
x.fillStyle = '#fff4d0'
x.shadowColor = '#ffe9a8'
x.shadowBlur = 16
for (const ex of [78, 178]) {
  x.beginPath()
  x.ellipse(ex, 80, 22, 13, 0, 0, Math.PI * 2)
  x.fill()
}
x.beginPath()
x.moveTo(30, 135)
x.quadraticCurveTo(128, 250, 226, 135)
x.quadraticCurveTo(128, 185, 30, 135)
x.fill()
x.fillStyle = '#000'
x.shadowBlur = 0
for (let i = 0; i < 13; i++) x.fillRect(44 + i * 13.5, 140 + Math.sin((i / 12) * Math.PI) * 26, 2.5, 26)
c.toDataURL("image/png")}
`

const browser = await launch({
  executablePath: process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`,
  headless: true,
})
try {
  const page = await browser.newPage()
  const sizes = [
    ['icon-192', 192, 0.86],
    ['icon-512', 512, 0.86],
    ['maskable-512', 512, 0.62],
    ['apple-touch-icon', 180, 0.8],
  ] as const
  await Promise.all(
    sizes.map(async ([name, size, safe]) => {
      const url = (await page.evaluate(draw(size, safe))) as string
      await Bun.write(`${root}icons/${name}.png`, Buffer.from(url.split(',')[1], 'base64'))
    }),
  )
} finally {
  await browser.close()
}
