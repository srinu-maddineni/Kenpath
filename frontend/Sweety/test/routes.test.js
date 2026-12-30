import assert from 'node:assert/strict'
import test from 'node:test'
import { readRoute, routePath } from '../src/routes.js'

const today = '2026-01-12'
const parse = path => readRoute(new URL(path, 'http://localhost'), today)

test('dashboard and report routes round-trip the chosen day and period', () => {
  for (const path of [
    '/dashboard',
    '/dashboard?date=2024-02-29',
    '/reports?date=2026-01-01',
    '/reports?period=previous&date=2025-12-31',
  ]) {
    assert.equal(routePath(parse(path), today), path)
  }
  assert.deepEqual(parse('/reports?period=previous'), { view: 'monthly', date: today })
})

test('history distinguishes a filter for today from all dates and keeps the page', () => {
  const route = { view: 'history', date: today, slot: 'After lunch', page: 2 }
  assert.deepEqual(parse(routePath(route, today)), route)
  assert.deepEqual(parse('/history'), { view: 'history', date: '', slot: '', page: 1 })
})

test('invalid dates and filters are discarded before a request is made', () => {
  for (const date of ['2025-02-29', '2026-01-13', '0000-10-01', '2025-13-03', 'bad']) {
    assert.equal(parse('/dashboard?date=' + date).date, today)
  }
  assert.equal(routePath(parse('/history?date=2025-04-31&page=-1&slot=other'), today), '/history')
})
