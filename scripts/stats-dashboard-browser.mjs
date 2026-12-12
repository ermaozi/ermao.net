import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname, resolve } from 'node:path'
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
    if (!path.startsWith(root + '/')) throw new Error('invalid path')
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
    await page.goto(address + route)
    await page.getByRole('heading', { name: locale === 'zh-CN' ? '流量来源' : 'Traffic sources' }).waitFor()
    assert.equal(await page.locator('.summary-total').textContent(), '4')
    const geo = await page.locator('.traffic-report').evaluate(element => ({ overflow: element.scrollWidth - element.clientWidth, flows: getComputedStyle(element.querySelector('.ranking-grid')).gridTemplateColumns.split(' ').length }))
    assert.equal(geo.flows, width === 390 ? 1 : 2)
    assert.ok(geo.overflow <= 1)
    assert.equal(await page.getByText('google.com', { exact: true }).count(), 1)
    await page.locator('.extra summary').click()
    assert.ok(await page.getByText('Chrome', { exact: true }).isVisible())
    await page.locator('.extra summary').click()
    await page.getByRole('button', { name: locale === 'zh-CN' ? '自选日期' : 'Custom dates' }).click()
    const next = new Date(now.current.end + 8*3600000 - 86400000).toISOString().slice(0,10)
    const prev = new Date(now.current.end + 8*3600000 - 2*86400000).toISOString().slice(0,10)
    await page.locator('input[type=date]').nth(0).fill(prev)
    await page.locator('input[type=date]').nth(1).fill(next)
    await page.getByRole('button', { name: locale === 'zh-CN' ? '查看' : 'Apply', exact: true }).click()
    await page.locator('.summary-total').waitFor()
    await page.locator('.trend-details summary').click()
    assert.equal(await page.locator('.trend-details tbody tr').count(), 48)
    assert.equal(await page.locator('.summary-total').textContent(), '4')
    assert.ok(await page.locator('.trend-current').getAttribute('d'))
    assert.deepEqual(errors, [])
    if (process.env.STATS_SCREENSHOT_DIR) {
      await page.locator('.trend-details summary').click()
      await page.locator('.traffic-report').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `stats-${width}.png`)})
    }
    await browserContext.close()
  }
} finally { await browser.close(); server.close(); database.close() }
console.log('Dashboard desktop and phone: totals, grouped sources, disclosure, two-day chart, no clipping, no runtime errors.')
