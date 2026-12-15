import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import handler from './worker.js'
import { loginToStats } from './auth-fixture.mjs'

class D1Database {
  constructor(db) {
    this.db = db
    this.queryCount = 0
    this.queries = []
  }

  prepare(sql) {
    const owner = this
    const db = this.db
    let values = []
    return {
      bind(...params) {
        values = params
        return this
      },
      async first() { return db.prepare(sql).get(...values) } ,
      async all() {
        owner.queryCount++
        owner.queries.push({ sql, values: [...values] })
        return { results: db.prepare(sql).all(...values) }
      }
    }
  }
}

test('rankings return the top 15 and popular excludes non-articles', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE views (path TEXT, ts INTEGER);
    CREATE TABLE article_like_counts (path TEXT, count INTEGER, updated_at INTEGER);
  `)

  const now = Date.now()
  const addView = db.prepare('INSERT INTO views (path, ts) VALUES (?, ?)')
  const addLikes = db.prepare('INSERT INTO article_like_counts VALUES (?, ?, ?)')
  for (let rank = 1; rank <= 20; rank++) {
    const path = `/article/post-${rank}/`
    for (let count = 0; count < rank; count++) addView.run(path, now)
    addLikes.run(path, rank, now)
  }
  for (let count = 0; count < 50; count++) addView.run('/', now)
  for (let count = 0; count < 40; count++) addView.run('/stats/', now)

  const env = { VIEWS_DB: new D1Database(db) }
  const ctx = { waitUntil() {} }
  const popular = await handler.fetch(new Request('https://www.ermao.net/api/stats/popular'), env, ctx).then(response => response.json())
  const likes = await handler.fetch(new Request('https://www.ermao.net/api/stats/likes/top?limit=15'), env, ctx).then(response => response.json())

  assert.equal(popular.length, 15)
  assert.equal(likes.length, 15)
  assert.equal(popular[0].path, '/article/post-20/')
  assert.ok(popular.every(item => item.path.startsWith('/article/')))
})

test('engagement batches multiple article counters into one D1 query', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE page_counts (path TEXT PRIMARY KEY, count INTEGER);
    CREATE TABLE article_like_counts (path TEXT PRIMARY KEY, count INTEGER, updated_at INTEGER);
    CREATE TABLE article_likes (
      path TEXT,
      visitor_hash TEXT,
      like_day TEXT,
      UNIQUE(path, visitor_hash, like_day)
    );
    INSERT INTO page_counts VALUES ('/article/one/', 3), ('/en/article/one/', 4), ('/article/two/', 5);
    INSERT INTO article_like_counts VALUES ('/article/one/', 2, 0), ('/article/two/', 1, 0);
  `)

  const d1 = new D1Database(db)
  const response = await handler.fetch(new Request('https://www.ermao.net/api/stats/engagement', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://www.ermao.net',
      'X-Ermao-Visitor': '123456789012345678901234'
    },
    body: JSON.stringify({ paths: ['/article/one/', '/article/two/'] })
  }), {
    VIEWS_DB: d1,
    LIKE_ID_SECRET: '12345678901234567890123456789012'
  }, { waitUntil() {} })
  const data = await response.json()

  assert.equal(response.status, 200)
  assert.equal(d1.queryCount, 1)
  assert.deepEqual(data.items.map(item => [item.path, item.views, item.count]), [
    ['/article/one/', 7, 2],
    ['/article/two/', 5, 1]
  ])
})

test('historical stats keep daily buckets and fill gaps in one D1 query', async (t) => {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE views (
      path TEXT,
      ts INTEGER,
      country TEXT,
      browser TEXT,
      ua TEXT,
      ref TEXT
    );
    CREATE INDEX idx_views_ts ON views(ts);
    CREATE TABLE daily_stats (
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      count INTEGER DEFAULT 0,
      PRIMARY KEY (date, type, name)
    );
  `)

  const dayStart = Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate()
  )
  const secondAggregatedDay = new Date(dayStart - 3 * 86400000).toISOString().slice(0, 10)
  const aggregatedDay = new Date(dayStart - 2 * 86400000).toISOString().slice(0, 10)
  const insertView = db.prepare('INSERT INTO views VALUES (?, ?, ?, ?, ?, ?)')
  for (let index = 0; index < 3; index++) {
    insertView.run('/article/aggregated/', dayStart - 2 * 86400000 + index, 'US', 'Chrome', '', 'direct')
  }
  for (let index = 0; index < 2; index++) {
    insertView.run('/article/missing/', dayStart - 86400000 + index, 'JP', 'Firefox', '', 'direct')
  }
  insertView.run('/article/today/', dayStart + 1, 'SG', 'Safari', '', 'direct')

  const insertDaily = db.prepare('INSERT INTO daily_stats VALUES (?, ?, ?, ?)')
  insertDaily.run(secondAggregatedDay, 'path', '/article/older/', 4)
  insertDaily.run(secondAggregatedDay, 'country', 'DE', 4)
  insertDaily.run(secondAggregatedDay, 'browser', 'Edge', 4)
  insertDaily.run(secondAggregatedDay, 'ref', 'direct', 4)
  insertDaily.run(secondAggregatedDay, 'total', 'total', 4)
  insertDaily.run(aggregatedDay, 'path', '/article/aggregated/', 3)
  insertDaily.run(aggregatedDay, 'country', 'US', 3)
  insertDaily.run(aggregatedDay, 'browser', 'Chrome', 3)
  insertDaily.run(aggregatedDay, 'ref', 'direct', 3)
  insertDaily.run(aggregatedDay, 'total', 'total', 3)

  const d1 = new D1Database(db)
  const getReport = await loginToStats(t, { VIEWS_DB: d1 })
  const response = await getReport('period=7d')
  const data = await response.json()

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal(data.total, 10)
  assert.equal(data.meta.source, 'hybrid')
  assert.equal(d1.queryCount, 1)
  const series = new Map(data.timeSeries.map(item => [item.label, item.count]))
  assert.equal(series.get(secondAggregatedDay), 4)
  assert.equal(series.get(aggregatedDay), 3)
  const plan = db.prepare(`EXPLAIN QUERY PLAN ${d1.queries[0].sql}`).all(...d1.queries[0].values)
  assert.ok(plan.some(row => String(row.detail).includes('idx_views_ts')))
})

test('private reports use the protected route without exposing legacy or alternate hosts', async () => {
  const ctx = { waitUntil() {} }
  const privateResponse = await handler.fetch(
    new Request('https://www.ermao.net/stats/api?period=24h'),
    {},
    ctx
  )
  const legacyResponse = await handler.fetch(
    new Request('https://www.ermao.net/api/stats?period=24h'),
    {},
    ctx
  )
  const alternateHostResponse = await handler.fetch(
    new Request('https://views.ermao.net/stats/api?period=24h'),
    {},
    ctx
  )
  const legacyWorkerResponse = await handler.fetch(
    new Request('https://views.ermao.net/stats?period=24h'),
    {},
    ctx
  )
  const writeResponse = await handler.fetch(
    new Request('https://www.ermao.net/api/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '/article/example/' })
    }),
    {},
    ctx
  )

  assert.equal(privateResponse.status, 503)
  assert.equal(legacyResponse.status, 404)
  assert.equal(alternateHostResponse.status, 404)
  assert.equal(legacyWorkerResponse.status, 404)
  assert.equal(writeResponse.status, 500)
})

test('hourly popular matches raw including late views, both partial hours and ties', async (t) => {
  const db = new DatabaseSync(':memory:')
  const h = 3600000
  const end = Math.floor(Date.now() / h) * h + 25 * 60000
  t.mock.method(Date, 'now', () => end)
  const start = end - 24 * h
  db.exec('CREATE TABLE views (path TEXT, ts INTEGER); CREATE INDEX v_ts_path ON views(ts,path);')
  db.exec(readFileSync(new URL('./popular-hourly.sql', import.meta.url), 'utf8'))
  db.prepare('UPDATE popular_hourly_coverage SET complete_from = ? WHERE id = 1').run(end - 25 * h)
  const insert = db.prepare('INSERT INTO views (path, ts) VALUES (?, ?)')
  for (const [path, ts] of [
    ['/article/a/', start - 1], ['/article/a/', start], ['/en/article/a/', start + 35 * 60000],
    ['/article/b/', end - 25 * 60000], ['/article/b/', end], ['/article/b/', end + 1],
    ['/blog/tags/', end - h], ['/article/b/page/2/', end - h], ['/', end - h],
    ['/article/c/', end - 9 * h], ['/article/d/', end - h],
  ]) insert.run(path, ts)
  const request = new Request('https://www.ermao.net/api/stats/popular')
  const d1 = new D1Database(db)
  const ctx = { waitUntil() {} }
  const raw = await handler.fetch(request, { VIEWS_DB: d1 }, ctx).then(r => r.json())
  assert.deepEqual(raw, [
    { path: '/article/a/', count: 2 }, { path: '/article/b/', count: 2 },
    { path: '/article/c/', count: 1 }, { path: '/article/d/', count: 1 },
  ])
  const env = { VIEWS_DB: d1, POPULAR_HOUR_MODE: 'serve' }
  assert.deepEqual(await handler.fetch(request, env, ctx).then(r => r.json()), raw)
  assert.match(d1.queries.at(-1).sql, /FROM popular_hourly/)
  db.prepare('UPDATE popular_hourly_coverage SET complete_from = ? WHERE id = 1').run(end)
  assert.deepEqual(await handler.fetch(request, env, ctx).then(r => r.json()), raw)
  assert.doesNotMatch(d1.queries.at(-1).sql, /FROM popular_hourly/)
})

test('manual consolidation accepts only POST and a bearer header', async () => {
  const url = 'https://www.ermao.net/api/stats/consolidate'
  const env = { ADMIN_SECRET: 'fixture-key', VIEWS_DB: {} }
  const read = await handler.fetch(new Request(url), env, {})
  assert.equal(read.status, 405)
  assert.equal(read.headers.get('allow'), 'POST')
  const queryCredential = await handler.fetch(new Request(url + '?key=fixture-key', { method: 'POST' }), env, {})
  assert.equal(queryCredential.status, 401)
  assert.equal(queryCredential.headers.get('cache-control'), 'private, no-store')
  const wrongHost = await handler.fetch(new Request('https://other.example/api/stats/consolidate', { method: 'POST' }), env, {})
  assert.equal(wrongHost.status, 404)
})

test('dashboard reports consecutive Beijing days without dropping trend or grouping domains after ranking', async (t) => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const add = db.prepare('INSERT INTO views (path, ts, country, browser, ref) VALUES (?, ?, ?, ?, ?)')
  const start = Date.parse('2026-11-01T00:00:00+08:00')
  const day = 86400000
  add.run('/article/test/', start - 1, 'CN', 'Chrome', 'https://excluded.example/')
  add.run('/article/test/', start, 'CN', 'Chrome', 'https://www.google.com/search')
  add.run('/article/test/', start + 3600000, 'CN', 'Chrome', 'https://google.com/?q=example')
  add.run('/article/test/', start + day, 'CN', 'Chrome', 'https://www.ermao.net/posts/vpn/')
  add.run('/article/test/', start + day + 1, 'CN', 'Chrome', '')
  add.run('/article/test/', start + 2 * day, 'CN', 'Chrome', 'https://excluded.example/')
  const getReport = await loginToStats(t, { VIEWS_DB: new D1Database(db) })
  const response = await getReport('view=dashboard&from=2026-11-01&through=2026-11-02')
  const data = await response.json()
  assert.equal(response.status, 200, JSON.stringify(data))
  assert.equal(data.meta.timeZone, 'Asia/Shanghai')
  assert.equal(data.meta.granularity, 'hour')
  assert.equal(data.total, 4)
  assert.equal(data.timeSeries.length, 48)
  assert.deepEqual(data.timeSeries.filter(p => p.count), [
    { label: '2026-11-01 00:00', count: 1 },
    { label: '2026-11-01 01:00', count: 1 },
    { label: '2026-11-02 00:00', count: 2 }
  ])
  assert.deepEqual(data.sources, { external: [{ name: 'google.com', count: 2 }], internal: 1, unknown: 1, otherExternal: 0 })
  assert.equal(data.refs, undefined)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
})

test('dashboard monthly boundaries combine daily aggregates and raw, keeping only exact Beijing-window days', async (t) => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const add = db.prepare('INSERT INTO views (path, ts, country, browser, ref) VALUES (?, ?, ?, ?, ?)')
  const stamp = x => Date.parse(x)
  add.run('/', stamp('2026-07-31T15:59:59Z'), 'CN', 'Chrome', 'https://a.test/1')
  add.run('/', stamp('2026-07-31T16:00:00Z'), 'CN', 'Chrome', 'https://www.a.test/2')
  add.run('/', stamp('2026-08-20T16:00:00Z'), 'CN', 'Chrome', 'https://a.test/3')
  db.exec(`INSERT INTO daily_stats VALUES
    ('2026-08-22','total','total',5),('2026-08-22','ref','https://www.a.test/4',3),
    ('2026-08-22','ref','https://api.ermao.net/a',2),
    ('2026-08-22','path','/',5);`)
  add.run('/', stamp('2026-08-31T15:59:59Z'), 'CN', 'Chrome', 'https://a.test/5')
  add.run('/', stamp('2026-08-31T16:00:00Z'), 'CN', 'Chrome', 'https://b.test/6')
  add.run('/', stamp('2026-11-30T16:00:00Z'), 'CN', 'Chrome', '')
  const getReport = await loginToStats(t, { VIEWS_DB: new D1Database(db) })
  const response = await getReport('view=dashboard&from=2026-08-01&through=2026-11-30')
  const data = await response.json()
  assert.equal(response.status, 200, JSON.stringify(data))
  assert.deepEqual(data.timeSeries, [
    { label: '2026-08', count: 8 },
    { label: '2026-09', count: 1 },
    { label: '2026-10', count: 0 },
    { label: '2026-11', count: 0 }
  ])
  assert.deepEqual(data.sources, { external: [{ name: 'a.test', count: 6 }, { name: 'b.test', count: 1 }], internal: 2, unknown: 0, otherExternal: 0 })
})

test('completed-day dashboard uses the same Beijing-length window and rejects invalid dates', async () => {
  const { dashboardConfig } = await import('./dashboard-report.js')
  const date = Date.parse('2026-12-12T09:30:00Z')
  const config = dashboardConfig(new URLSearchParams('period=7d'), date)
  assert.deepEqual(config.current, { start: Date.parse('2026-12-05T00:00:00+08:00'), end: Date.parse('2026-12-12T00:00:00+08:00') })
  assert.equal(config.previous.end, config.current.start)
  assert.equal(config.current.end - config.current.start, config.previous.end - config.previous.start)
  assert.throws(() => dashboardConfig(new URLSearchParams('from=2026-11-31&through=2026-12-11'), date))
  assert.throws(() => dashboardConfig(new URLSearchParams('from=2026-12-12&through=2026-12-12'), date))
  assert.throws(() => dashboardConfig(new URLSearchParams('period=constructor'), date))
  const boundary = dashboardConfig(new URLSearchParams('period=24h'), date)
  assert.equal(boundary.current.end, Date.parse('2026-12-12T09:00:00Z'))
})

test('invalid dashboard dates still return 400 after login without querying D1', async (t) => {
  const prepare = t.mock.fn(() => { throw new Error('Do not query the database') })
  const getReport = await loginToStats(t, { VIEWS_DB: { prepare } })
  const response = await getReport('view=dashboard&from=2026-11-31&through=2026-12-11')
  assert.equal(response.status, 400)
  assert.equal(prepare.mock.callCount(), 0)
})

test('the current and legacy private report are scoped to the documented protected path', async () => {
  const env = { VIEWS_DB: { prepare() { throw new Error('Do not query the database') } } }
  for (const path of ['/api/stats/stats', '/api/stats/stats?view=dashboard', '/stats/api/?view=dashboard']) {
    const response = await handler.fetch(new Request('https://www.ermao.net' + path), env, { waitUntil() {} })
    assert.equal(response.status, 404)
  }
})

test('dashboard today starts at Beijing midnight and 30-day comparison aligns weekdays without overlap', async () => {
  const { dashboardConfig } = await import('./dashboard-report.js')
  const date = Date.parse('2026-12-13T10:48:00+08:00')
  const today = dashboardConfig(new URLSearchParams('period=today&detail=1'), date)
  assert.equal(today.current.start, Date.parse('2026-12-13T00:00:00+08:00'))
  assert.equal(today.current.end, Date.parse('2026-12-13T10:00:00+08:00'))
  assert.equal(today.previous.end, Date.parse('2026-12-12T10:00:00+08:00'))
  const empty = dashboardConfig(new URLSearchParams('period=today&detail=1'), today.current.start)
  assert.equal(empty.current.start, empty.current.end)
  assert.equal(empty.includeComparison, false)
  const long = dashboardConfig(new URLSearchParams('period=30d&detail=1'), date)
  assert.equal((long.current.start - long.previous.start) / 86400000, 35)
  assert.equal(long.current.end-long.current.start, long.previous.end-long.previous.start)
  assert.ok(long.previous.end <= long.current.start)
})

test('article movement includes new and disappeared pages and merges historical and raw visits before ranking', async (t) => {
  const { dashboardConfig } = await import('./dashboard-report.js')
  const config = dashboardConfig(new URLSearchParams('period=7d&detail=1'))
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const add = db.prepare("INSERT INTO views(path,ts) VALUES (?,?)")
  const hour = 3600000
  const day = 24*hour
  const daily = db.prepare("INSERT INTO daily_stats(date,type,name,count) VALUES (?,?,?,?)")
  const dataDay = new Date(config.current.start + day).toISOString().slice(0,10)
  daily.run(dataDay, 'total', 'total', 8)
  daily.run(dataDay, 'path', '/article/gain/', 8)
  for (let i=0;i<8;i++) add.run('/article/gain/', Date.parse(dataDay+'T00:00:00Z') + i)
  for (let i=0;i<7;i++) add.run('/article/drop/', config.previous.start + i)
  for (let i=0;i<15;i++) add.run('/stats/', config.current.start + i)
  for (let i=0;i<4;i++) add.run('/article/noise/', config.current.start + i)
  add.run('/article/gain/', config.current.start)
  add.run('/article/gain/', config.previous.start)
  for (let i=0;i<5;i++) add.run('/en/blog/new/', config.current.start + i)
  const getReport = await loginToStats(t, { VIEWS_DB: new D1Database(db) })
  const response = await getReport('view=dashboard&period=7d&detail=1')
  const data = await response.json()
  assert.equal(response.status, 200, JSON.stringify(data))
  assert.deepEqual(data.articleMovement, {
    rising: [{ path:'/article/gain/', current:9, previous:1 }, { path:'/en/blog/new/', current:5, previous:0 }],
    falling: [{ path:'/article/drop/', current:0, previous:7 }],
  })
  assert.equal(data.timeSeries.map(x=>x.count).reduce((a,b)=>a+b),data.total)
})

test('weekday-aligned report ignores the gap and leaves old reports on the original window', async (t) => {
  const { dashboardConfig } = await import('./dashboard-report.js')
  const modern = dashboardConfig(new URLSearchParams('period=30d&detail=1'))
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const add = db.prepare('INSERT INTO views (path, ts) VALUES (?,?)')
  add.run('/article/hit/', modern.current.start)
  add.run('/article/hit/', modern.previous.start)
  add.run('/article/gap/', modern.previous.end)
  const getReport = await loginToStats(t, { VIEWS_DB: new D1Database(db) })
  const get = async query => {
    const response = await getReport('view=dashboard&' + query)
    const report = await response.json()
    assert.equal(response.status, 200, JSON.stringify(report))
    return report
  }
  const detail = await get('period=30d&detail=1')
  assert.equal(detail.total, 1)
  assert.equal(detail.previousPeriod.total, 1)
  assert.deepEqual(detail.articleTagsInput.pages.map(p=>p.path), ['/article/hit/'])
  assert.equal(detail.timeSeries.length, 30)
  assert.equal(detail.previousPeriod.timeSeries.length, 30)
  assert.equal(Date.parse(detail.timeSeries[0].label) - Date.parse(detail.previousPeriod.timeSeries[0].label), 35*86400000)
  const legacy = await get('period=30d')
  assert.equal(legacy.previousPeriod.range.end, legacy.range.start)
  assert.equal(legacy.articleTagsInput, undefined)
})
