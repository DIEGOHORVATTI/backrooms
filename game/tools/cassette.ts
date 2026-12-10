import { $ } from 'bun'

const SDK = '<script src="https://cassette.gg/sdk/v2-shim.js"></script>'
const root = new URL('..', import.meta.url).pathname
const out = `${root}build/cassette`

await $`rm -rf ${out} ${root}cassette.zip && mkdir -p ${out}`
await $`bun run build`.cwd(root)
await $`cp -r dist assets icons media style.css CREDITS.txt manifest.webmanifest ${out}`.cwd(root)
await $`cp icons/icon-512.png ${out}/media/icon.png`.cwd(root)
await $`rm -f ${out}/dist/*.map`
const page = await Bun.file(`${root}index.html`).text()
await Bun.write(`${out}/index.html`, page.replace('<head>', `<head>\n    ${SDK}`))
await $`zip -qr ${root}cassette.zip .`.cwd(out)
console.log(`cassette.zip pronto (${out})`)
