import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname, resolve, relative, isAbsolute, sep } from 'node:path'
import { chromium } from 'playwright'
import { DatabaseSync } from 'node:sqlite'
import worker from '../cloudflare/stats/worker.js'
import { dashboardConfig } from '../cloudflare/stats/dashboard-report.js'

const root = resolve('docs/.vuepress/dist')
const database = new DatabaseSync(':memory:')
database.exec(await readFile('cloudflare/stats/schema.sql', 'utf8'))
const now = dashboardConfig(new URLSearchParams('period=7d'))
const insert = database.prepare('INSERT INTO views(path,ts,ref,country,browser) VALUES(?,?,?,?,?)')
for (const [index, ref] of ['https://www.google.com/one', 'https://google.com/two', '', 'https://www.ermao.net/blog/freeappleid/'].entries()) {
  insert.run('/posts/vpn/', now.current.end - (index + 1) * 3600000, ref, 'CN', 'Chrome')
}
for (let i=0;i<6;i++)
  insert.run('/article/0gematwc/', now.previous.end - (i+1)*3600000, '', 'CN', 'Chrome')
const env = {
  VIEWS_DB: {
    prepare(sql) {
      return { bind(...args) { return { all: async () => ({ results: database.prepare(sql).all(...args) }) } } }
    }
  }
}
const mimetypes = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml' }
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'https://www.ermao.net')
    if (url.pathname === '/stats/api') {
      const api = await worker.fetch(new Request(url), env, { waitUntil() {} })
      res.writeHead(api.status, Object.fromEntries(api.headers))
      res.end(await api.text())
      return
    }
    const path = join(root, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '')
    const rel = relative(root, path)
    if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) throw new Error('invalid path')
    const value = await readFile(path)
    res.writeHead(200, { 'Content-Type': mimetypes[extname(path)] || 'application/octet-stream' })
    res.end(value)
  } catch { res.writeHead(404); res.end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const address = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] })
try {
  for (const [width, locale, route] of [[1280, 'zh-CN', '/stats/'], [390, 'en-US', '/en/stats/']]) {
    const browserContext = await browser.newContext({ viewport: { width, height: 900 }, locale, timezoneId: 'America/Los_Angeles' })
    const page = await browserContext.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const todayInitial = page.waitForResponse(response => response.url().includes('period=today&detail=1'))
    await page.goto(address + route)
    assert.equal((await todayInitial).status(), 200)
    const trend = page.locator('[data-series-slots="12"]')
    await trend.waitFor()
    assert.match(await trend.getAttribute('data-series-first'), / 00:00$/)
    assert.match(await trend.getAttribute('data-series-last'), / 22:00$/)
    assert.equal(await page.getByRole('button', { name: locale === 'zh-CN' ? '今天' : 'Today', exact: true }).getAttribute('aria-pressed'), 'true')
    await page.locator('[data-series-yesterday-full="true"]').waitFor()
    const legend = page.locator('.series-key')
    const actual = legend.locator('button.key-actual')
    assert.equal(await actual.getAttribute('aria-pressed'), 'true')
    await actual.click()
    assert.equal(await actual.getAttribute('aria-pressed'), 'false')
    await actual.click()
    assert.equal(await actual.getAttribute('aria-pressed'), 'true')
    assert.ok(await legend.locator('button.key-previous').isVisible())
    if (width === 390) {
      const grid = await page.locator('.insight-grid').evaluate(el => ({
        cols: getComputedStyle(el).gridTemplateColumns.split(' ').length,
        overflow: el.scrollWidth > el.clientWidth + 1,
      }))
      assert.equal(grid.cols, 2)
      assert.equal(grid.overflow, false)
    }
    await page.evaluate(theme => document.documentElement.setAttribute('data-theme', theme), width === 390 ? 'dark' : 'light')
    if (process.env.STATS_SCREENSHOT_DIR) {
      await page.locator('.overview-card').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `overview-${width}.png`)})
      await page.locator('.trend-card').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `trend-${width}.png`)})
    }
    const weekly = page.waitForResponse(response => response.url().includes('period=7d&detail=1'))
    await page.getByRole('button', { name: locale === 'zh-CN' ? '7 天' : '7 days', exact: true }).click()
    assert.equal((await weekly).status(), 200)
    await page.locator('.stats-dashboard .trend-card canvas').waitFor()
    await page.waitForFunction(() => document.querySelector('[data-series-slots="7"]'))
    assert.equal(await page.locator('.total-value strong').textContent(), '4')
    const layout = await page.locator('.overview-card').evaluate(el => {
      const panel = el.querySelector('.insights-panel').getBoundingClientRect()
      const card = el.getBoundingClientRect()
      const grid = getComputedStyle(el).gridTemplateColumns.split(' ').length
      return { clip: panel.right - card.right, grid }
    })
    assert.equal(layout.grid, width === 390 ? 1 : 2)
    assert.ok(layout.clip <= 1)
    assert.equal(await page.locator('.trend-card .chart-badge').textContent(), locale === 'zh-CN' ? '7 个数据点' : '7 data points')
    assert.equal(await page.locator('[data-series-total]').getAttribute('data-series-total'), '4')
    assert.equal(await page.locator('[data-source-total]').getAttribute('data-source-total'), '4')
    assert.ok(await page.getByText('google.com', { exact: true }).isVisible())
    assert.ok(await page.locator('.period-comparison').isVisible())
    assert.equal(await page.locator('.movement-list .falling').textContent(), '−6')
    const headline = page.locator('.movement-list li a').first()
    assert.equal(await headline.getAttribute('title'), await headline.textContent())
    assert.deepEqual(await headline.evaluate(el => {
      const style = getComputedStyle(el)
      return [style.whiteSpace, style.textOverflow]
    }), ['nowrap', 'ellipsis'])
    await page.locator('.insights-panel .quick-read').waitFor()
    const tags = page.locator('.insights-panel .tag-details')
    assert.equal(await tags.getAttribute('open'), null)
    await tags.locator('summary').click()
    const density = await tags.locator('.tag-grid').evaluate(el => ({
      layout: getComputedStyle(el).display,
      wrap: getComputedStyle(el).flexWrap,
      colors: [...el.children].map(li => [li.dataset.heat, getComputedStyle(li).color]),
      rowHeights: [...el.children].map(li => li.getBoundingClientRect().height),
      overflow: el.scrollWidth > el.clientWidth + 1,
    }))
    assert.equal(density.layout, 'flex')
    assert.equal(density.wrap, 'wrap')
    const colors = new Map(density.colors)
    assert.ok(colors.has('hot'))
    assert.equal(new Set(colors.values()).size, colors.size)
    assert.equal(colors.get('hot'), width === 390 ? 'rgb(255, 170, 160)' : 'rgb(163, 61, 49)')
    assert.match(await tags.locator('.tag-chip').first().locator('strong').textContent(), /^4$/)
    assert.ok(density.rowHeights.length > 0 && density.rowHeights.every(h => h <= 45))
    assert.equal(density.overflow, false)
    if (process.env.STATS_SCREENSHOT_DIR) {
      if (width === 390) await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
      await page.locator('.quick-read').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `hotspots-${width}.png`)})
      await page.screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `stats-${width}.png`)})
    }
    const next = new Date(now.current.end + 8*3600000 - 86400000).toISOString().slice(0,10)
    const prev = new Date(now.current.end + 8*3600000 - 2*86400000).toISOString().slice(0,10)
    await page.locator('input[type=date]').nth(0).fill(prev)
    await page.locator('input[type=date]').nth(1).fill(next)
    const requested = page.waitForResponse(response => {
      const url = new URL(response.url())
      return url.pathname === '/stats/api' && url.searchParams.get('from') === prev && url.searchParams.get('through') === next
    })
    await page.getByRole('button', { name: locale === 'zh-CN' ? '查询' : 'Apply', exact: true }).click()
    assert.equal((await requested).status(), 200)
    await page.waitForFunction(() => document.querySelector('.trend-card .chart-badge')?.textContent.includes('48'))
    assert.equal(await page.locator('[data-series-total]').getAttribute('data-series-total'), '4')
    assert.equal(await page.locator('[data-source-total]').getAttribute('data-source-total'), '4')
    assert.equal(await page.locator('.total-value strong').textContent(), '4')
    assert.equal(await page.locator('.period-comparison').count(), 0)
    const thirty = page.waitForResponse(response => response.url().includes('period=30d&detail=1'))
    await page.getByRole('button', { name: locale === 'zh-CN' ? '30 天' : '30 days', exact: true }).click()
    assert.equal((await thirty).status(), 200)
    await page.locator('.trend-card').getByText(/按星期对齐|Aligned by weekday/).waitFor()
    const today = page.waitForResponse(response => response.url().includes('period=today&detail=1'))
    await page.getByRole('button', { name: locale === 'zh-CN' ? '今天' : 'Today', exact: true }).click()
    const todayReport = await (await today).json()
    if (todayReport.timeSeries.length) assert.match(todayReport.timeSeries[0].label, / 00:00$/)
    assert.deepEqual(errors, [])
    // Fixed Beijing afternoon with a rising measured line and falling forecast
    // at their shared point, independent of when this check is run.
    const fixture = await browserContext.newPage()
    await fixture.addInitScript(() => {
      const paths = new WeakMap()
      const trace = (object, args) => {
        if (!paths.has(object)) paths.set(object, [])
        paths.get(object).push(args)
      }
      for (const type of [CanvasRenderingContext2D, Path2D]) {
        const curve = type.prototype.bezierCurveTo
        type.prototype.bezierCurveTo = function (...args) {
          trace(this, args)
          return curve.apply(this, args)
        }
      }
      const begin = CanvasRenderingContext2D.prototype.beginPath
      CanvasRenderingContext2D.prototype.beginPath = function (...args) {
        paths.delete(this)
        return begin.apply(this, args)
      }
      const stroke = CanvasRenderingContext2D.prototype.stroke
      window.trendTrace = {}
      CanvasRenderingContext2D.prototype.stroke = function (...args) {
        if (this.canvas.closest('.trend-card') && ['#2f7f98', '#30a88f'].includes(this.strokeStyle)) {
          const curves = paths.get(args[0] || this)
          if (curves?.length) window.trendTrace[this.strokeStyle] = curves
        }
        return stroke.apply(this, args)
      }
    })
    const dayStart = Date.parse('2026-12-13T16:00:00Z')
    const hours = (date, counts) => counts.map((count, i) => ({
      label: date + ' ' + String(i).padStart(2, '0') + ':00', count,
    }))
    const measured = hours('2026-12-14', [240,240,165,165,75,75,70,70,190,190,340,340,300,300,400,400])
    const yesterday = hours('2026-12-13', [270,270,170,170,80,80,70,70,145,145,220,220,245,245,255,255,275,275,240,240,305,305,385,385])
    await fixture.route('**/stats/api?**', route => {
      const previous = new URL(route.request().url()).searchParams.has('from')
      const timeSeries = previous ? yesterday : measured
      return route.fulfill({json: {
        total: timeSeries.reduce((sum, row) => sum + row.count, 0), timeSeries,
        range: { start: previous ? dayStart - 86400000 : dayStart, end: previous ? dayStart : dayStart + 16 * 3600000 },
        meta: { timeZone: 'Asia/Shanghai', generatedAt: dayStart + 16 * 3600000 },
        sources: { external: [] },
      }})
    })
    const fixtureErrors = []
    fixture.on('pageerror', error => fixtureErrors.push(error.message))
    await fixture.goto(address + route)
    const fixtureTrend = fixture.locator('[data-series-forecast="true"]')
    await fixtureTrend.waitFor()
    await fixture.waitForFunction(() => {
      const actual = window.trendTrace['#2f7f98']?.at(-1)
      const forecast = window.trendTrace['#30a88f']?.[0]
      // Both control handles have the measured turning point's height,
      // giving the visible solid and dotted strokes the same tangent.
      return actual && forecast && Math.abs(actual[3] - actual[5]) < 0.01
        && Math.abs(forecast[1] - actual[5]) < 0.01
    })
    assert.equal(await fixtureTrend.getAttribute('data-series-total'), '3560')
    assert.equal(await fixture.locator('button.key-forecast').getAttribute('aria-pressed'), 'true')
    if (process.env.STATS_SCREENSHOT_DIR) {
      await fixture.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
      await fixture.locator('.trend-card').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `forecast-${width}.png`), animations: 'disabled'})
    }
    await fixture.locator('button.key-forecast').click()
    assert.equal(await fixture.locator('button.key-forecast').getAttribute('aria-pressed'), 'false')
    assert.equal(await fixture.locator('button.key-actual').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(fixtureErrors, [])
    await browserContext.close()
  }
} finally { await browser.close(); server.close(); database.close() }
console.log('Stats desktop and phone: Beijing midnight, two-hour groups, accessible legend, compact layout, and exact two-day totals.')
