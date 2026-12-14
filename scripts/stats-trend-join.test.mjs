import assert from 'node:assert/strict'
import { test } from 'node:test'
import { smoothTrendJoin, trendJoinPlugins } from '../docs/.vuepress/plugins/stats/client/trend-join.mjs'

const point = (x, y, cp) => ({ x, y, ...cp })
function pair(last, right) {
  return [point(0, 60), point(30, last, { cp1x: 20, cp1y: 30 }),
    point(30, last, { cp2x: 45, cp2y: 30 }), point(75, right)]
}
function slopes(end, start) {
  return [(end.y - end.cp1y) / (end.x - end.cp1x), (start.cp2y - start.y) / (start.cp2x - start.x)]
}

test('a turn between actual and forecast shares a flat tangent without moving the data points', () => {
  const points = pair(20, 38)
  assert.equal(smoothTrendJoin(...points), true)
  assert.deepEqual(slopes(points[1], points[2]), [0, 0])
  assert.deepEqual(points.map(({ x, y }) => [x, y]), [[0, 60], [30, 20], [30, 20], [75, 38]])
})
test('continued growth shares a nonzero tangent and cannot overshoot either segment', () => {
  const [left, end, start, right] = pair(30, 12)
  assert.equal(smoothTrendJoin(left, end, start, right), true)
  const [incoming, outgoing] = slopes(end, start)
  assert.ok(Math.abs(incoming - outgoing) < 1e-12 && incoming < 0)
  assert.ok(left.y > end.cp1y && end.cp1y > end.y)
  assert.ok(start.y > start.cp2y && start.cp2y > right.y)
})
test('missing, unaligned and skipped points are not joined', () => {
  const points = pair(20, 38)
  assert.equal(smoothTrendJoin(...points.slice(1)), false)
  points[2].skip = true
  assert.equal(smoothTrendJoin(...points), false)
  points[2].skip = false
  points[2].y += 1
  assert.equal(smoothTrendJoin(...points), false)
})
test('the renderer adjusts the visible solid and dotted strokes only when both are visible', () => {
  const [left, end, start, right] = pair(20, 38)
  let visible = false
  let calls = 0
  const meta = points => ({ data: points, iScale: { axis: 'x' }, dataset: { updateControlPoints() { calls++ } } })
  const metas = [meta([left, end]), null, meta([null, start, right])]
  const chart = {
    data: { datasets: [{ seriesKey: 'actual' }, { seriesKey: 'previous' }, { seriesKey: 'forecast', forecastStart: 2 }] },
    isDatasetVisible: index => index === 0 || visible,
    getDatasetMeta: index => metas[index],
  }
  trendJoinPlugins[0].beforeDatasetsDraw(chart)
  assert.equal(calls, 0)
  visible = true
  trendJoinPlugins[0].beforeDatasetsDraw(chart)
  assert.equal(calls, 2)
  assert.deepEqual(slopes(end, start), [0, 0])
})
