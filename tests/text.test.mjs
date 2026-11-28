import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanText, decodeEntities, fixMojibake } from '../engine/normalizer.js'
import { parseFeed } from '../engine/rss.js'
import { decodeBody } from '../engine/realIngestion.js'

test('entidades: tildes, eñes, dobles y numéricas', () => {
  assert.equal(decodeEntities('Espa&ntilde;a aprob&oacute; el 3&ordm; &laquo;plan&raquo; &amp;eacute; &#8220;ya&#8221;'), 'España aprobó el 3º «plan» é “ya”')
})

test('codificación rota (UTF-8 leído como Latin-1) se repara; texto sano no se toca', () => {
  assert.equal(fixMojibake('EspaÃ±a gana el tÃ­tulo â€œhoyâ€\u009d'), 'España gana el título “hoy”')
  assert.equal(fixMojibake('Texto sano: niño “hoy”'), 'Texto sano: niño “hoy”')
})

test('coletillas de los feeds fuera', () => {
  assert.equal(cleanText('<p>Llueve en Madrid.</p> The post Llueve appeared first on Diario X.'), 'Llueve en Madrid.')
  assert.equal(cleanText('Sube el paro en octubre [&#8230;]'), 'Sube el paro en octubre')
  assert.equal(cleanText('El Gobierno aprueba la ley. Seguir leyendo'), 'El Gobierno aprueba la ley.')
})

test('feed en ISO-8859-1 se lee con su codificación', async () => {
  const xml = '<?xml version="1.0" encoding="ISO-8859-1"?><rss><channel><item><title>Espa\xf1a y Le\xf3n</title><link>https://a.es/1</link></item></channel></rss>'
  const items = parseFeed(await decodeBody(new Response(Uint8Array.from(xml, (c) => c.charCodeAt(0)))))
  assert.equal(items[0].title, 'España y León')
})

test('una sola tarjeta por noticia: titulares casi iguales del mismo día se juntan', async () => {
  const { mergeNearDuplicates } = await import('../engine/dedupe.js')
  const at = '2026-11-18T09:00:00Z'
  const list = mergeNearDuplicates([
    { id: 'a', title: 'El Gobierno aprueba la reforma de las pensiones en el Consejo de Ministros', renivya_score: 80, published_at: at },
    { id: 'b', title: 'El Consejo de Ministros aprueba la reforma de las pensiones', renivya_score: 60, published_at: at },
    { id: 'c', title: 'El Real Madrid gana al Barcelona en el clásico', renivya_score: 70, published_at: at },
  ])
  assert.deepEqual(list.map((s) => s.id), ['a', 'c'])
  assert.deepEqual(list[0].duplicates, ['b'])
})

test('tipografía de imprenta: comillas, rayas y puntos suspensivos', async () => {
  const { typographize } = await import('../engine/typography.js')
  assert.equal(typographize('Dijo "basta" y se fue...', 'es'), 'Dijo «basta» y se fue…')
  assert.equal(typographize('El acuerdo - firmado ayer - entra en vigor', 'es'), 'El acuerdo — firmado ayer — entra en vigor')
  assert.equal(typographize('He said "enough" - it\'s over', 'en'), 'He said “enough” – it’s over')
  assert.equal(typographize('Un "solo', 'es'), 'Un "solo')
})
