// 1. GitHub Pages no conoce las rutas de la app: sirve 404.html para cualquier ruta
//    desconocida, así que 404.html es una copia de index.html y React Router hace el resto.
// 2. El service worker recibe la lista de archivos de esta versión para precachearlos
//    (la app funciona sin conexión aunque nunca se haya abierto una pantalla).
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'

const DIST = 'dist'
if (!existsSync(join(DIST, 'index.html'))) process.exit(0)
copyFileSync(join(DIST, 'index.html'), join(DIST, '404.html'))

// 3. Una página por noticia con su titular, entradilla y foto en las etiquetas que leen
//    WhatsApp, iMessage o Telegram: al compartir el enlace sale una tarjeta con la noticia.
const APP_URL = (process.env.APP_URL || '').replace(/\/?$/, '/')
const appData = join(DIST, 'data', 'app.json')
if (process.env.APP_URL && existsSync(appData)) {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8')
  const esc = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const cut = (x, n) => (String(x || '').length > n ? `${String(x).slice(0, n - 1).replace(/\s+\S*$/, '')}…` : String(x || ''))
  const stories = JSON.parse(readFileSync(appData, 'utf8')).entities?.Story || []
  let made = 0
  for (const s of stories) {
    if (!s.id || !/^[\w-]+$/.test(s.id) || !s.title) continue
    const url = `${APP_URL}story/${s.id}/`
    const desc = cut(s.summary, 200)
    const image = /^https:\/\//.test(s.image_url || '') ? s.image_url : `${APP_URL}icons/icon-512.png`
    const meta = [
      `<meta name="description" content="${esc(desc)}" />`,
      '<meta property="og:site_name" content="RENIVYA" />',
      '<meta property="og:type" content="article" />',
      `<meta property="og:title" content="${esc(s.title)}" />`,
      `<meta property="og:description" content="${esc(desc)}" />`,
      `<meta property="og:image" content="${esc(image)}" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      s.published_at ? `<meta property="article:published_time" content="${esc(s.published_at)}" />` : '',
      `<meta name="twitter:card" content="${s.image_url ? 'summary_large_image' : 'summary'}" />`,
      `<link rel="canonical" href="${esc(url)}" />`,
      `<title>${esc(cut(s.title, 110))} · RENIVYA</title>`,
    ].filter(Boolean).join('\n    ')
    const page = html.replace(/<!--og-->[\s\S]*?<!--\/og-->/, meta)
    mkdirSync(join(DIST, 'story', s.id), { recursive: true })
    writeFileSync(join(DIST, 'story', s.id, 'index.html'), page)
    made++
  }
  console.log(`postbuild: ${made} páginas de noticia con vista previa para compartir`)
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}
const files = walk(DIST)
  .map((p) => relative(DIST, p).split('\\').join('/'))
  .filter((p) => /^(assets|icons|geo)\//.test(p))
  .sort()
const version = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 12)
const swPath = join(DIST, 'sw.js')
const sw = readFileSync(swPath, 'utf8')
  .replace("const VERSION = 'renivya-dev'", `const VERSION = 'renivya-${version}'`)
  .replace('const PRECACHE = []', `const PRECACHE = ${JSON.stringify(files.map((f) => `./${f}`))}`)
writeFileSync(swPath, sw)
console.log(`postbuild: 404.html + sw.js (${files.length} archivos, versión ${version})`)
