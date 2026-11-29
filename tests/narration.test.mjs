import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildNarration, forSpeech } from '../src/lib/narration.js'

test('narración: el texto se adapta al oído', () => {
  assert.equal(forSpeech('EE. UU. sube un 2% «según» la UE (Bruselas) — hoy', 'es'), 'Estados Unidos sube un 2 por ciento según la Unión Europea, Bruselas, hoy')
  assert.equal(forSpeech('Prices rose 3% in the U.S.', 'en'), 'Prices rose 3 per cent in the U S')
})

test('narración: titular, entradilla, historia sin repetir, por qué importa y cierre', () => {
  const t = (k, v = {}) => ({ 'listen.sources': `La han contado ${v.list}.`, 'listen.sourcesMany': `${v.first} y ${v.n} medios más` }[k] || k)
  const segs = buildNarration(
    { title: 'Un terremoto sacude Chile', summary: 'Un sismo de magnitud 6,1 sacudió el sur.', body: ['Un sismo de magnitud 6,1 sacudió el sur del país.', 'No hay víctimas.'], why_it_matters: 'Afecta a la costa' },
    { locale: 'es', t, section: 'Internacional', sources: ['El País', 'BBC', 'ABC', 'Clarín'] }
  )
  const texts = segs.map((s) => s.text)
  assert.equal(texts[0], 'Internacional.')
  assert.equal(texts[1], 'Un terremoto sacude Chile.')
  assert.ok(!texts.includes('Un sismo de magnitud 6,1 sacudió el sur del país.'), 'no repite la entradilla')
  assert.ok(texts.includes('No hay víctimas.'))
  assert.equal(texts.at(-1), 'La han contado El País, BBC y 2 medios más.')
})

test('no repite frases ya dichas ni la coletilla de última hora', () => {
  const story = {
    title: 'Un terremoto sacude Chile',
    summary: 'Última hora: un terremoto de magnitud 6,1 ha sacudido el sur de Chile. Las autoridades no tienen constancia de víctimas.',
    body: ['Las autoridades no tienen constancia de víctimas. Varias localidades fueron evacuadas.'],
  }
  const segs = buildNarration(story, { locale: 'es', section: 'Última hora' })
  const all = segs.map((s) => s.text).join(' ')
  assert.equal(all.match(/constancia/g).length, 1)
  assert.ok(!/^Última hora/.test(segs.find((s) => s.label === 'listen.summary').text))
  assert.match(all, /Varias localidades fueron evacuadas/)
})
