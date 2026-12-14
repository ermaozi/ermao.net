import test from 'node:test'
import assert from 'node:assert/strict'
import { matchedChange } from '../docs/.vuepress/plugins/stats/client/overview-metrics.mjs'
import { todayTrend } from '../docs/.vuepress/plugins/stats/client/trend-display.mjs'
import {
  referenceDay, cumulativeTimeline, cumulativeMilestones, changeTimeline, articleRows, rankArticles, movementBreakdown,
} from '../docs/.vuepress/plugins/stats/client/report-insights.mjs'

const H = 3600000, D = H * 24
const start = Date.parse('2026-12-14T00:00:00+08:00')
function period(at, numbers, unit = H) {
  return {
    range: { start: at, end: at + numbers.length * unit }, total: numbers.reduce((a, b) => a + b, 0),
    timeSeries: numbers.map((count, i) => ({ count,
      label: new Date(at + 8 * H + i * unit).toISOString().slice(0, unit === H ? 16 : 10).replace('T', ' ') })),
  }
}
const measured = [215,145,124,106,69,51,86,114,190,245,340,385,370,320,371,429,343,294,243,344,485,427,390]
const prior = [260,220,162,138,100,80,44,76,124,226,250,290,230,200,213,297,301,249,211,269,290,320,390,380]
const full = period(start - D, prior)
const report = n => ({ ...period(start, measured.slice(0, n)), previousPeriod: period(start - D, prior.slice(0, n)) })

test('hourly deltas reconcile with the net change and identify gains separately from volume', () => {
  const data = report(16)
  const result = changeTimeline(data, 'today', matchedChange(data, 'today'))
  assert.deepEqual([result.gain, result.loss, result.focus], [900, -250, 14])
  assert.deepEqual([result.highest.label, result.highest.delta], ['14:00–15:00', 158])
  assert.deepEqual([result.lowest.label, result.lowest.delta], ['01:00–02:00', -75])
  assert.equal(result.rows.length, 16)
})

test('every completed hour reconciles, with no double count of the first hour of an unfinished pair', () => {
  for (let n = 1; n < 24; n++) {
    const r = report(n), comp = matchedChange(r, 'today')
    const reference = referenceDay(r, full.timeSeries)
    const { bins } = todayTrend(start, r.timeSeries, reference)
    const running = cumulativeTimeline(r, 'today', reference, bins, comp)
    assert.equal(running.length, 25)
    assert.equal(running[n].value, r.total)
    assert.equal(running[n].previous, r.previousPeriod.total)
    assert.equal(running[24].previous, full.total)
    assert.equal(running[24].displayLabel, '24:00')
    assert.ok(running.slice(n + 1).every(row => row.value === null))
    assert.ok(running.slice(0, n + 1).every(row => row.forecast === null))
    if (n < 4) assert.equal(running[24].forecast, null)
    else {
      const total = bins.reduce((a, b) => a + (b.value ?? b.forecast), 0)
      assert.equal(running[24].forecast, total, 'cutoff ' + n)
      let last = r.total
      for (const row of running.slice(n + 1)) {
        assert.ok(row.forecast >= last)
        last = row.forecast
      }
    }
    const diff = changeTimeline(r, 'today', comp)
    assert.equal(diff.gain + diff.loss, comp.delta)
  }
})

test('no fabricated movement at midnight or when a time series is incomplete or out of order', () => {
  const zero = report(0)
  assert.equal(changeTimeline(zero,'today',null),null)
  assert.deepEqual(cumulativeTimeline(zero, 'today', [], [], null), [])
  const data = report(8)
  const comp = matchedChange(data, 'today')
  data.timeSeries[4].label = data.timeSeries[5].label
  assert.equal(changeTimeline(data, 'today', comp), null)
  assert.deepEqual(cumulativeTimeline(data, 'today', [], [], comp), [])
  assert.equal(changeTimeline(report(2), 'today', null), null)
})

test('a conflicting full prior-day snapshot falls back to the matched sample, no extrapolation', () => {
  const data = report(16)
  const stale = full.timeSeries.map(r => ({ ...r }))
  stale[2].count++
  assert.equal(referenceDay(data, stale), data.previousPeriod.timeSeries)
  assert.equal(referenceDay(data, full.timeSeries.slice(0, 23)), data.previousPeriod.timeSeries)
  assert.deepEqual(referenceDay({ ...data, previousPeriod: null }, null), [])
  const rows = cumulativeTimeline(data, 'today', data.previousPeriod.timeSeries, [], matchedChange(data,'today'))
  assert.equal(rows[16].previous, 2910)
  assert.equal(rows[17].previous, null)
  assert.equal(rows[17].forecast, null)
})

test('7 and 30 days retain the 7-day and 35-day offsets instead of shifting weekdays', () => {
  for (const n of [7, 30]) {
    const name = n + 'd'
    const earlier = start - (n === 7 ? 7 : 35) * D
    const r = { ...period(start, Array(n).fill(100), D), previousPeriod: period(earlier, Array(n).fill(112), D) }
    const comp = matchedChange(r, name)
    const rows = cumulativeTimeline(r, name, [], [], comp)
    assert.deepEqual([rows.at(-1).value, rows.at(-1).previous], [100 * n, 112 * n])
    const diff = changeTimeline(r, name, comp)
    assert.deepEqual([diff.highest, diff.gain, diff.loss, diff.focus], [null, 0, -12 * n, 0])
    r.previousPeriod.timeSeries[1].label = '2000-01-01'
    assert.equal(changeTimeline(r, name, comp), null)
    assert.ok(cumulativeTimeline(r, name, [], [], comp).every(row => row.previous === null))
  }
})

const pages = [[1115,915],[999,567],[128,230],[262,517],[372,180],[73,55]]
  .map(([current, previous], i) => ({ path: '/article/' + i + '/', current, previous }))
const dashboard = { ...report(16), articleTagsInput: { pages }, articleMovement:{rising: [pages[1]], falling: [pages[3]]} }
const comparison = matchedChange(dashboard, 'today')
test('overlapping detail lists are deduplicated, non-article paths and tiny changes excluded', () => {
  const rows = articleRows(dashboard)
  assert.equal(rows.length, 6)
  assert.equal(rankArticles(rows, 'popular', true)[0].current, 1115)
  assert.deepEqual(rankArticles(rows, 'rising', true).map(row => row.delta), [432,200,192,18])
  assert.deepEqual(rankArticles(rows, 'falling', true).map(row => row.delta), [-255,-102])
  assert.deepEqual(rankArticles(rows, 'falling', false), [])
  assert.deepEqual(rankArticles([{current: 10, previous: 6, delta: 4}], 'rising', true), [])
  assert.deepEqual(articleRows({total: 4, pages: [{path: '/',count: 2},{path: '/article/hi/',count: 5}]}), [])
})

test('waterfall balances all pages including unlisted paths, never dividing by net change', () => {
  const rows = articleRows(dashboard)
  const chart = movementBreakdown(rows, comparison)
  assert.equal(chart.steps[0].delta,432)
  assert.equal(chart.steps.at(-1).delta,183)
  assert.equal(chart.steps.at(-1).end,650)
  assert.equal(chart.net.delta,650)
  assert.equal(comparison.delta - chart.steps[0].delta,218)
  for (const key of [null, pages[5].path]) {
    const { steps, net } = movementBreakdown(rows, comparison, key)
    assert.equal(steps.reduce((n,s)=>n+s.current,0),3560)
    assert.equal(steps.reduce((n,s)=>n+s.previous,0),2910)
    assert.ok([...steps,net].every(s=>s.left >= 0 && s.width >= 0 && s.width+s.left <= 100.000001))
    if (key) assert.ok(steps.some(s=>s.path === key))
  }
})

test('net zero and opposite-direction movements stay meaningful, bad subtotals fail closed', () => {
  const rows = articleRows(dashboard)
  for (const total of [2910,3000]) {
    const result = movementBreakdown(rows,{current:3000,previous:total,delta:3000-total})
    assert.equal(result.net.delta,3000-total)
  }
  const negative = movementBreakdown(rows,{current:3000,previous:3600,delta:-600})
  assert.ok(negative.zero > 0)
  assert.equal(negative.net.left,0)
  assert.equal(movementBreakdown(rows,{current:100, previous:190, delta:-90}), null)
  assert.equal(movementBreakdown(rows, null), null)
  assert.equal(movementBreakdown([rows[0], rows[0]],comparison),null)
})

test('reject shifted days and stale comparisons even when totals still add up', () => {
  const r = report(16)
  const comp = matchedChange(r, 'today')
  assert.equal(changeTimeline(r, 'today', { ...comp, current: comp.current + 1 }), null)
  r.previousPeriod = period(start - 2 * D, prior.slice(0, 16))
  assert.equal(changeTimeline(r, 'today', comp), null)
  assert.deepEqual(cumulativeTimeline(period(start + H, [1, 2]), 'today', [], [], null), [])
})

test('when one article outweighs net growth the rest of the site can be falling', () => {
  const rows = articleRows(dashboard)
  rows[0].current -= 351
  rows[0].delta -= 351
  rows[1].current += 351
  rows[1].delta += 351
  const result = movementBreakdown(rows, comparison)
  assert.equal(result.steps[0].delta, 783)
  assert.equal(result.net.delta - result.steps[0].delta, -133)
  assert.equal(result.steps.at(-1).end, result.net.delta)
})

test('cumulative crossover uses whole measured hours, never a future estimate or interpolated time', () => {
  const r = report(16)
  const rows = cumulativeTimeline(r, 'today', full.timeSeries, todayTrend(start, r.timeSeries, full.timeSeries).bins, matchedChange(r,'today'))
  const result = cumulativeMilestones(rows)
  assert.deepEqual(result.extreme, { index: 6, label: '06:00', delta: -250 })
  assert.deepEqual(result.turn, { index: 11, label: '11:00', delta: 5 })
  const earlier = cumulativeMilestones(rows.slice(0, 8))
  assert.equal(earlier.turn, null)
  assert.equal(earlier.extreme.delta, -250)
  const bad = rows.map(row => ({...row}))
  bad[10].value = null
  bad[10].forecast = 5000
  assert.equal(cumulativeMilestones(bad).turn, null)
})

test('ties, repeated crossovers, and an entirely flat cumulative series', () => {
  const make = values => values.map((n,i)=>({value:100*(i+1)+n,previous:100*(i+1),displayLabel:String(i)}))
  const { extreme, turn } = cumulativeMilestones(make([-4, 0, 1, 5, 0, -2, 0, -3]))
  assert.deepEqual(extreme, {index: 3, label: '3', delta: 5})
  assert.deepEqual(turn, {index: 5, label: '5', delta: -2})
  assert.deepEqual(cumulativeMilestones(make([0,0,0])), {extreme: null,turn: null})
  assert.equal(cumulativeMilestones(make([0,3,0,4])).turn, null)
})
