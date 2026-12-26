import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isUrgentHeadline } from '../engine/scoring.js'
import { inQuietHours, pickAlerts } from '../scripts/notify.mjs'

test('«Última hora» es para hechos, no para repasos', () => {
  assert.equal(isUrgentHeadline('Un terremoto de magnitud 6,1 sacude el sur de Chile'), true)
  assert.equal(isUrgentHeadline('Rusia atacó Kiev con misiles balísticos'), true)
  assert.equal(isUrgentHeadline('Las buenas noticias a nivel internacional en un 2026 marcado por los conflictos'), false)
  assert.equal(isUrgentHeadline('Guía del ocio para el fin de semana'), false)
  assert.equal(isUrgentHeadline('¿Qué pasará con el ataque?'), false)
})

test('avisos: respeta las horas de silencio y los temas apagados', () => {
  const night = new Date('2026-12-26T23:30:00Z')
  assert.equal(inQuietHours({ quiet: { from: 23, to: 8 }, tz: 'UTC' }, night), true)
  assert.equal(inQuietHours({ quiet: { from: 1, to: 8 }, tz: 'UTC' }, night), false)
  assert.equal(inQuietHours({}, night), false)
  const s = { id: 'a', title: 'T', is_breaking: true, status: 'active', category: 'sports', breaking_detected_at: night.toISOString(), countries: ['ES'], source_countries: ['ES'], content_language: 'es' }
  assert.equal(pickAlerts([s], { now: night }).length, 1)
  assert.equal(pickAlerts([s], { now: night, off: ['sports'] }).length, 0)
})
