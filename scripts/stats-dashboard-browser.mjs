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
    const initial = page.waitForResponse(response => response.url().includes('/stats/api?view=dashboard&period=7d'))
    await page.goto(address + route)
    assert.equal((await initial).status(), 200)
    await page.locator('.stats-dashboard .trend-card canvas').waitFor()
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
    if (process.env.STATS_SCREENSHOT_DIR) {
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
    await browserContext.close()
  }
} finally { await browser.close(); server.close(); database.close() }
console.log('Classic dashboard desktop and phone: original overview, no clipping, grouped sources and exact Beijing-time two-day totals.')
