import assert from 'node:assert/strict'
import test from 'node:test'
import { deleteReading, loadView, saveReading, slots } from '../src/readings.js'

// Provide the browser storage and API boundary without a live account.
Object.defineProperty(globalThis, 'sessionStorage', {
  value: { getItem: key => key === 'sweety.token' ? 'test-token' : null },
})

function mockApi(t, responses) {
  return t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    const result = responses[`${options.method} ${url}`]
    assert.ok(result, `Unexpected request: ${options.method} ${url}`)
    return Response.json(result.body ?? result, { status: result.status ?? 200 })
  })
}

test('daily results follow slot order and preserve empty slots for adding readings', async t => {
  mockApi(t, {
    'GET /api/reports/daily?date=2026-01-02': {
      readings: [{ id: 9, slot: 'After lunch', value: 145 }, { id: 3, slot: 'Morning', value: 105 }],
      summary: { total_readings: 2, average: 125 },
    },
  })
  const { readings, points } = await loadView('daily', '2026-01-02')
  assert.deepEqual(readings.map(row => row.slot), slots)
  assert.deepEqual(readings[1], { reading_date: '2026-01-02', slot: 'After breakfast' })
  assert.deepEqual(points.map(point => point.value), [105, undefined, 145, undefined])
  assert.equal(readings[2].id, 9)
})

test('month to date uses daily means for the plot and the API summary for all readings', async t => {
  mockApi(t, {
    'GET /api/reports/month-to-date?date=2026-01-03': { summary: { average: 133.7 } },
    'GET /api/readings': { readings: [
      { reading_date: '2026-01-04', value: 110 },
      { reading_date: '2026-01-03', value: 160 },
      { reading_date: '2026-01-01', value: 131 },
      { reading_date: '2026-01-01', value: 110 },
      { reading_date: '2025-12-31', value: 110 },
    ] },
  })
  const { summary, points } = await loadView('month-to-date', '2026-01-03')
  assert.equal(summary.average, 133.7)
  assert.deepEqual(points.map(point => point.value), ['120.5', null, '160.0'])
  assert.deepEqual(points.map(point => point.count), [2, 0, 1])
})

test('previous month covers leap days and the January year boundary even when empty', async t => {
  mockApi(t, {
    'GET /api/reports/monthly?date=2024-03-15': { summary: { total_readings: 0 } },
    'GET /api/reports/monthly?date=2026-01-01': { summary: { total_readings: 0 } },
    'GET /api/readings': { readings: [] },
  })
  const feb = await loadView('monthly', '2024-03-15')
  assert.equal(feb.points.length, 29)
  assert.equal(feb.points.at(-1).date, '2024-02-29')
  const dec = await loadView('monthly', '2026-01-01')
  assert.equal(dec.start, '2025-12-01')
  assert.equal(dec.end, '2025-12-31')
  assert.ok(dec.points.every(point => point.value === null))
})

test('reading changes use the correct API methods and surface slot conflicts', async t => {
  const api = mockApi(t, {
    'POST /api/readings': { status: 201, body: { reading: { id: 42 } } },
    'PUT /api/readings/42': { status: 409, body: { message: 'Slot already used' } },
    'DELETE /api/readings/42': { message: 'Deleted' },
  })
  const body = { reading_date: '2026-01-02', slot: 'Morning', value: 123 }
  const { reading } = await saveReading(undefined, body)
  assert.deepEqual(JSON.parse(api.mock.calls[0].arguments[1].body), body)
  await assert.rejects(saveReading(reading.id, body), { status: 409, message: 'Slot already used' })
  await deleteReading(reading.id)
})
