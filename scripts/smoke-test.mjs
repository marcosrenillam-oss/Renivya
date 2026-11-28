// Prueba de pantallas antes de publicar: abre la app ya construida (dist/) en un iPhone
// simulado, crea una cuenta y recorre todas las pantallas. Falla si alguna da un error de
// JavaScript o se queda en blanco. Guarda una captura de cada una en smoke/.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium, devices } from 'playwright'

const BASE = process.env.BASE_PATH || '/'
const PORT = 4173
const ROOT = `http://localhost:${PORT}${BASE}`
mkdirSync('smoke', { recursive: true })

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', env: process.env })
const stop = () => server.kill('SIGTERM')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(ROOT)).ok) return
    } catch {
      /* aún arrancando */
    }
    await wait(500)
  }
  throw new Error('el servidor de prueba no arrancó')
}

const failures = []
let browser
try {
  await waitForServer()
  browser = await chromium.launch()
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'es-ES', deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  let current = 'arranque'
  page.on('pageerror', (e) => failures.push(`${current}: ${e.message}`))

  await page.goto(ROOT)
  await wait(3200) // pantalla de carga
  await page.getByRole('button', { name: 'Empezar' }).click()
  await page.getByPlaceholder('Tu nombre').fill('Prueba')
  await page.locator('input[type=email]').fill('prueba@example.com')
  await page.locator('input[type=password]').fill('prueba1234')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Entrar en RENIVYA' }).click()
  await wait(3000)

  const checks = [
    ['portada', '', 'main a[href*="/story/"]'],
    ['lo-mas-importante', 'top-stories', 'main a[href*="/story/"]'],
    ['mundo', 'world', 'main h1'],
    ['buscar', 'search', 'input[type=search]'],
    ['guardadas', 'saved', 'main h1'],
    ['perfil', 'profile', 'main h2'],
    ['estado', 'status', 'main h1'],
    ['acerca-de', 'about', 'main h1'],
    ['aviso-legal', 'legal', 'main h1'],
  ]
  for (const [name, path, selector] of checks) {
    current = name
    await page.goto(ROOT + path)
    try {
      await page.locator(selector).first().waitFor({ timeout: 10000 })
    } catch {
      failures.push(`${name}: no aparece ${selector}`)
    }
    await wait(800)
    await page.screenshot({ path: `smoke/${name}.png` })
  }

  current = 'noticia'
  await page.goto(ROOT)
  const href = await page.locator('main a[href*="/story/"]').first().getAttribute('href')
  if (href) {
    await page.goto(new URL(href, ROOT).href)
    try {
      await page.locator('article h1').first().waitFor({ timeout: 10000 })
    } catch {
      failures.push('noticia: no aparece el titular')
    }
    await wait(800)
    await page.screenshot({ path: 'smoke/noticia.png' })
  } else failures.push('portada: sin enlaces a noticias')
} catch (e) {
  failures.push(`prueba: ${e.message}`)
} finally {
  await browser?.close()
  stop()
}

if (failures.length) {
  console.error(`✗ ${failures.length} problema(s):\n  - ${failures.join('\n  - ')}`)
  process.exit(1)
}
console.log('✓ todas las pantallas cargan sin errores (capturas en smoke/)')
