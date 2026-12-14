import test from 'node:test'
import assert from 'node:assert/strict'
import { browserDistribution, regionData, mapFrame, mapDots, mapLabels } from '../docs/.vuepress/plugins/stats/client/report-charts.mjs'

test('browser slices use all views, including missing or capped groups', () => {
  const data = [9, 32, 1, 5, 2, 7].map((count, i) => ({count, ua_group: 'Browser' + i}))
  const pieces = browserDistribution(data, 80)
  assert.deepEqual(pieces.map(p => p.count), [32, 9, 7, 5, 2, 25])
  assert.equal(pieces[0].fraction, .4)
  assert.equal(pieces[1].start, .4)
  assert.equal(pieces.at(-1).remainder, true)
  assert.equal(pieces.at(-1).start + pieces.at(-1).fraction, 1)
  assert.equal(browserDistribution(data.slice(0,1), 9).length, 1)
  assert.deepEqual(browserDistribution(data, 0), [])
  assert.deepEqual(browserDistribution(data, 12), [])
  assert.deepEqual(browserDistribution([{count:-3}], 6), [])
  assert.deepEqual(browserDistribution([], 10), [])
})

test('world pins represent country totals without fabricating unknown positions', () => {
  const rows = regionData({total: 140, countries: [{country:'CN', count:100}, {country:'US',count:25}, {country:'XX',count:10}]})
  const points = mapDots(rows, mapFrame(rows,false))
  assert.equal(rows.length,3)
  assert.equal(points.length,2)
  assert.equal(points[1].radius,2*points[0].radius)
  assert.ok(points[1].x>points[0].x)
})

test('city pins require an exact country and place match and stay inside the fitted view', () => {
  const report = {total: 300, cities: [
    {country:'CN',city:'Shanghai',count:120},{country:'CN',city:'Beijing',count:60},
    {country:'CN',city:'Shenzhen',count:50},{country:'CN',city:'suzhou',count:18},
    {country:'US',city:'Beijing',count:12},{country:'CN',city:'Hangzhou',count:4},
  ]}
  const rows = regionData(report,true)
  assert.equal(rows.length,5)
  assert.equal(rows[0].point[2],'上海')
  assert.equal(rows[3].point,undefined)
  assert.equal(rows[4].point,undefined)
  const frame = mapFrame(rows,true)
  assert.ok(frame.scale>1)
  const dots = mapDots(rows,frame)
  assert.equal(dots.length,3)
  assert.ok(dots.every(d => d.x>=0 && d.x<=720 && d.y>=0 && d.y<=296))
  assert.deepEqual(regionData({total: 100, cities:report.cities},true), [])
})

test('crowded city labels avoid each other and never alter marker positions', () => {
  const rows = regionData({total: 200, cities: ['Shenzhen','Guangzhou','Dongguan','Shanghai','Hangzhou']
    .map((city,i) => ({country:'CN', city, count: 24-i}))}, true)
    .map(row => ({ ...row, label: row.city, number: String(row.count) }))
  const dots = mapDots(rows, mapFrame(rows,true))
  const initial = JSON.stringify(dots)
  for (let index = 0; index < rows.length; index++) {
    const labels = mapLabels(rows,dots,index)
    assert.ok(labels.some(label => label.selected && label.index === index))
    labels.forEach((a,i) => {
      assert.ok(a.x - a.w/2 >= 0 && a.x + a.w/2 <= 720)
      assert.ok(a.y - a.h/2 >= 0 && a.y + a.h/2 <= 296)
      for (const b of labels.slice(i+1)) {
        assert.ok(Math.abs(a.x-b.x) >= (a.w+b.w)/2 || Math.abs(a.y-b.y) >= (a.h+b.h)/2)
      }
    })
  }
  assert.equal(JSON.stringify(dots), initial)
})

test('later location pages show their own labels and enable markers beyond rank 25', () => {
  const report = { total: 400, countries: ['CN','JP','DE','FR','BR','CA','AU','MX','NZ','GB','HK','SG','KR','TH','IN',
    'ES','PT','IT','NL','SE','NO','FI','IS','PL','AE','US'].map((country, i) => ({ country, count: 26 - i })) }
  const rows = regionData(report).map(r => ({ ...r, label: r.country, number: String(r.count) }))
  const dots = mapDots(rows, mapFrame(rows,false))
  assert.equal(dots.length, 26)
  assert.deepEqual(mapLabels(rows,dots,25).map(r => r.text), ['US  1'])
  assert.ok(mapLabels(rows,dots,6).every(r => r.index >= 5 && r.index < 10))
})
