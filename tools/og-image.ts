import { launch } from 'puppeteer-core'

const root = new URL('..', import.meta.url).pathname
const url = process.argv[2] ?? 'http://127.0.0.1:8780/'
const check = process.argv[3]

const browser = await launch({
  executablePath: process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630 })
  await page.goto(url, { waitUntil: 'load' })
  await page.click('#title')
  await page.waitForFunction(
    `window.backrooms?.getState().mode === 'lobby' && window.backrooms.getState().state === 'play'`,
    { timeout: 120000 },
  )
  await page.evaluate(`window.backrooms.face(${check ? '99, 4' : '4.5, -3'})`)
  await new Promise((r) => setTimeout(r, 2500))
  if (check) await page.screenshot({ path: check })
  else {
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>('body > *:not(canvas)'))
        el.style.display = 'none'
      const t = document.createElement('div')
      t.innerHTML =
        '<b style="font:900 112px Arial Black,sans-serif;letter-spacing:.12em">BACKROOMS</b>' +
        '<p style="font:bold 38px Courier New,monospace;margin:8px 0 0">terror em grupo • 11 níveis • até 8 amigos</p>'
      Object.assign(t.style, {
        position: 'fixed',
        left: '0',
        right: '0',
        bottom: '48px',
        textAlign: 'center',
        color: '#fff4d0',
        textShadow: '0 4px 24px #000, 0 0 4px #000',
        zIndex: '99',
      })
      document.body.append(t)
    })
    await page.screenshot({ path: `${root}icons/og.jpg`, type: 'jpeg', quality: 82 })
  }
} finally {
  await browser.close()
}
