import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import handler from './worker.js'
import { dashboardConfig } from './dashboard-report.js'

const fixed = Date.parse('2026-12-14T16:35:00+08:00')
const optIn = 'view=dashboard&period=today&detail=1&cities=1'
const config = (q, time = fixed) => dashboardConfig(new URLSearchParams(q), time)
const { start, end } = config(optIn).current

test('city detail is explicit, bounded to today and separately cached', () => {
  const today = config(optIn)
  assert.equal(today.includeCities, true)
  assert.notEqual(today.cacheKey, config(optIn.replace('&cities=1','')).cacheKey)
  for (const q of ['period=today&detail=1','from=2026-12-11&through=2026-12-11&cities=1&detail=1',
    'period=30d&detail=1&cities=1','period=1y&detail=1&cities=1','period=24h&detail=1&cities=1']) {
    assert.equal(config(q).includeCities, false)
  }
  assert.equal(config(optIn, start + 500).includeCities, false)
})

async function checkReport(t, legacy = false) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  if (legacy) db.exec('ALTER TABLE views DROP COLUMN city')
  const count = { queries: 0 }
  const env = { VIEWS_DB: {
    prepare(sql) {
      count.queries++
      const stmt = db.prepare(sql)
      return { bind: (...params) => ({ all: async () => ({ results: stmt.all(...params) }) }) }
    }
  } }
  const add = (code, city, n, at = end - 1) => {
    for (let i=0; i<n; i++) {
      if (legacy) db.prepare('INSERT INTO views(ts,path,country) VALUES (?,?,?)').run(at,'/',code)
      else db.prepare('INSERT INTO views(ts,path,country,city) VALUES (?,?,?,?)').run(at,'/',code,city)
    }
  }
  add('CN', 'Beijing', 6, start)
  add('CN', ' Seoul ', 2)
  add('KR', 'Seoul', 5)
  add('CN', 'smallsample', 4)
  add('CN', '  ', 6)
  add('US', null, 5)
  add('US', 'Future', 11, end)
  add('US', 'Yesterday', 8, start - 1)
  t.mock.method(Date, 'now', () => fixed)
  const read = async q => {
    count.queries = 0
    const r = await handler.fetch(new Request('https://www.ermao.net/stats/api?' + q), env, { waitUntil() {} })
    assert.equal(r.status, 200)
    assert.equal(r.headers.get('Cache-Control'), 'private, no-store')
    return r.json()
  }
  const original = await read(optIn.replace('&cities=1', ''))
  const queries = count.queries
  const next = await read(optIn)
  assert.equal(next.total, 28)
  assert.equal(original.cities, undefined)
  assert.deepEqual(next.timeSeries, original.timeSeries)
  assert.deepEqual(next.previousPeriod, original.previousPeriod)
  assert.deepEqual(next.sources, original.sources)
  assert.deepEqual(next.countries, original.countries)
  if (legacy) assert.equal(next.cities, undefined)
  else {
    assert.equal(count.queries, queries)
    assert.deepEqual(next.cities, [{country:'CN', city:'Beijing', count:6}, {country:'KR', city:'Seoul', count:5}])
  }
}

test('city aggregates suppress small groups, blank labels, the previous day and uncompleted hours', t => checkReport(t))
test('an older database without city still serves the original report', t => checkReport(t, true))
