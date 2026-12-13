import assert from 'node:assert/strict'
import { test } from 'node:test'
import { todayDisplayBuckets } from '../docs/.vuepress/plugins/stats/client/trend-display.mjs'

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
