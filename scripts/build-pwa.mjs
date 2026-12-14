// Include the versioned source packs as data, not executable scripts.
import {createHash} from 'node:crypto'
import {readFile, readdir, writeFile} from 'node:fs/promises'

const root = new URL('../dist/', import.meta.url)
const hash = data => createHash('sha256').update(data).digest('base64')
const worker = await readFile(new URL('sw.js', import.meta.url), 'utf8')
const files = (await readdir(root)).filter(name =>
  name !== 'sw.js' && (/^[\w-]+\.(html|css|js|png|svg|woff2|webmanifest)$/.test(name) ||
    /^source-pack-[a-f0-9]+-\d+\.json$/.test(name))
).sort()
const assets = {}
for (const file of files) {
  assets[file] = 'sha256-' + hash(await readFile(new URL(file, root)))
}
const manifest = JSON.stringify(assets)
const version = hash(worker + manifest)
await writeFile(new URL('sw.js', root),
  `const VERSION = ${JSON.stringify(version)}\nconst FILES = ${manifest}\n` + worker)
console.log(`Offline cache prepared for ${files.length} TTY Lab files`)
