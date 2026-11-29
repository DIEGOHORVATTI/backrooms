import { launch } from 'puppeteer-core'

const [out, model, anim = ''] = process.argv.slice(2)
if (!out || !model)
  throw new Error('usage: bun tools/shoot.ts out.png ../assets/models/x.glb [anim]')

const browser = await launch({
  executablePath: process.env.CHROME ?? `${process.env.HOME}/.local/bin/google-chrome`,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.setViewport({ width: 1200, height: 420 })
  await page.goto(
    `http://127.0.0.1:8780/tools/view.html?m=${encodeURIComponent(model)}&anim=${anim}`,
  )
  await page.waitForFunction('window.done', { timeout: 60000 })
  console.log(JSON.stringify(await page.evaluate('window.done')))
  await page.screenshot({ path: out })
} finally {
  await browser.close()
}
