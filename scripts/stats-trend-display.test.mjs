import assert from 'node:assert/strict'
import { test } from 'node:test'
import { todayDisplayBuckets, todayTrend } from '../docs/.vuepress/plugins/stats/client/trend-display.mjs'

test('today keeps all 24 Beijing hour slots, without treating future hours as zero', () => {
  const start = Date.parse('2026-12-12T16:00:00Z')
  const x = todayDisplayBuckets(start, [
    { label: '2026-12-13 00:00', count: 0 },
    { label: '2026-12-13 01:00', count: 5 },
    { label: '2026-12-12 02:00', count: 99 },
  ])
  assert.equal(x.length, 24)
  assert.deepEqual(x.slice(0, 3), [
    { displayLabel: '2026-12-13 00:00', value: 0 },
    { displayLabel: '2026-12-13 01:00', value: 5 },
    { displayLabel: '2026-12-13 02:00', value: null },
  ])
  assert.deepEqual(x.at(-1), { displayLabel: '2026-12-13 23:00', value: null })
  assert.ok(todayDisplayBuckets(start, []).every(bucket => bucket.value === null))
})

const start = Date.parse('2026-12-12T16:00:00Z')
const slots = (date, length, count) => Array.from({ length }, (_, i) => ({
  label: date + ' ' + String(i).padStart(2, '0') + ':00',
  count: typeof count === 'function' ? count(i) : count,
}))

test('two-hour chart keeps yesterday whole, and estimates only unfinished blocks', () => {
  const { bins, completePrior } = todayTrend(start, slots('2026-12-13', 5, 60), slots('2026-12-12', 24, i => i < 5 ? 30 : 12))
  assert.equal(completePrior, true)
  assert.equal(bins.length, 12)
  assert.deepEqual(bins[0], { displayLabel: '2026-12-13 00:00', previousLabel: '2026-12-12 00:00', value: 120, previous: 60, forecast: null })
  // The 04–06 bucket includes a measured 60 and a predicted 24, not a fabricated actual.
  assert.deepEqual([bins[2].value, bins[2].previous, bins[2].forecast], [null, 42, 84])
  assert.deepEqual(bins.at(-1), { displayLabel: '2026-12-13 22:00', previousLabel: '2026-12-12 22:00', value: null, previous: 24, forecast: 48 })
})

test('missing yesterday or low-volume baselines never turn into a forecast', () => {
  const current = slots('2026-12-13', 8, 4)
  const limited = todayTrend(start, current, slots('2026-12-12', 8, 4))
  assert.equal(limited.completePrior, false)
  assert.ok(limited.bins.slice(4).every(b => b.previous === null))
  assert.ok(limited.bins.every(b => b.forecast === null))
  assert.ok(todayTrend(start, current, slots('2026-12-12', 24, 0)).bins.every(b => b.forecast === null))
  assert.ok(todayTrend(start, slots('2026-12-13', 3, 50), slots('2026-12-12', 24, 50)).bins.every(b => b.forecast === null))
  assert.ok(todayTrend(start, [], slots('2026-12-12', 24, 15)).bins.every(b => b.value === null && b.previous === 30))
})
