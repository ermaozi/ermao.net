import test from 'node:test'
import assert from 'node:assert/strict'
import { articlePath, referringDomains, largestPageChange, matchedChange } from '../docs/.vuepress/plugins/stats/client/overview-metrics.mjs'
import { todayTrend } from '../docs/.vuepress/plugins/stats/client/trend-display.mjs'

const H = 3600000, D = H * 24, start = Date.parse('2026-12-14T00:00:00+08:00')
const hours = (at, counts) => counts.map((count, i) => ({ label: new Date(at + (i + 8) * H).toISOString().slice(0,16).replace('T',' '), count }))
const current = { range: { start, end:start + 2 * H }, total:320, timeSeries:hours(start,[160,160]) }
const previous = { range: {start:start-D, end:start-D+2*H}, total:140, timeSeries:hours(start-D,[50,90]) }
test('today compares matching Beijing windows, no missing or mismatched history', () => {
  const dashboard = {...current, previousPeriod:previous}
  assert.equal(matchedChange(dashboard,'today').delta, 180)
  assert.equal(matchedChange({...dashboard, previousPeriod:null},'today'), null)
  assert.equal(matchedChange({...dashboard, previousPeriod:{...previous, range:{start:start-D, end:start}}},'today'), null)
  assert.equal(matchedChange({...dashboard, previousPeriod:{...previous, timeSeries:previous.timeSeries.slice(1)}},'today'), null)
  assert.equal(matchedChange({...dashboard, previousPeriod:{...previous,total:141}},'today'), null)
  assert.equal(matchedChange(dashboard,'custom'), null)
})
test('reported zero is valid but midnight with no observed hours is not a comparison', () => {
  const dashboard = {...current, previousPeriod: {...previous,total:0,timeSeries:hours(start-D,[0,0])}}
  assert.deepEqual([matchedChange(dashboard,'today').percentage,matchedChange(dashboard,'today').delta], [null,320])
  assert.equal(matchedChange({...dashboard, range:{start,end:start},total:0,timeSeries:[]},'today'), null)
})
test('the largest absolute article delta can oppose the site or outweigh its net change', () => {
  const match = matchedChange({ ...current, previousPeriod: previous }, 'today')
  const gain = { path: '/article/example/', current: 110, previous: 100 }
  const drop = { path: '/blog/b/', current: 0, previous: 110 }
  const movement = { rising: [gain], falling: [drop] }
  assert.deepEqual(largestPageChange(movement, match), { ...drop, delta: -110 })
  assert.equal(largestPageChange(movement, null), null)
  const big = { ...gain, current: 320, previous: 0 }
  assert.deepEqual(largestPageChange({ rising: [gain, big] }, match), { ...big, delta: 320 })
  assert.equal(largestPageChange({ rising: [{ ...gain, current: 321 }, { ...gain, path: '/' }] }, match), null)
  assert.equal(largestPageChange({ falling: [{ ...drop, previous: 141 }] }, match), null)
})

test('exclude navigation paths and keep individual articles', () => {
  for (const path of ['/', '/blog', '/blog/tags/', '/blog/categories/', '//example.org', '/blog/a/?query=x', '/blog/page/2/', '/en/blog/archives/', '/blog/../../a', '/blog/..']) {
    assert.equal(articlePath(path), false, path)
  }
  for (const path of ['/blog/a/', '/en/article/test/', '/posts/vpn/']) assert.ok(articlePath(path))
})

test('referrals contain only named positive counts from a reconciled report', () => {
  const data = {
    external: [{ name: 'bing.com', count: 3 }, { name: 'google.com.hk', count: 12 }, { name: 'example.org', count: 0 }],
    internal: 3, unknown: 4, otherExternal: 2,
  }
  assert.deepEqual(referringDomains(data, 24), [data.external[1], data.external[0]])
  assert.deepEqual(referringDomains(data, 30), [])
  assert.deepEqual(referringDomains({ ...data, unknown: undefined }, 24), [])
  assert.deepEqual(referringDomains(null, 24), [])
  assert.deepEqual(referringDomains({ ...data, external: [{name: 'https://example.org/secret', count: 15}] }, 24), [])
})

test('a missing measurement or too small a baseline disables forecast, not yesterday’s reference', () => {
  const yesterday=hours(start-D,Array(24).fill(11))
  const today=hours(start,Array(6).fill(15))
  assert.ok(todayTrend(start,today,yesterday).bins.some(b=>b.forecast!==null))
  assert.ok(todayTrend(start,today.slice(1),yesterday).bins.every(b=>b.forecast===null))
  assert.ok(todayTrend(start,today,hours(start-D,Array(24).fill(1))).bins.every(b=>b.forecast===null))
  assert.ok(todayTrend(start,hours(start,Array(6).fill(0)),yesterday).bins.every(b=>b.forecast===null))
  const partial=todayTrend(start,today.slice(0,5),yesterday).bins[2]
  assert.equal(partial.partial,true)
  assert.equal(partial.value,null)
})
