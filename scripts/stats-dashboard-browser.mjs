import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname, resolve, relative, isAbsolute, sep } from 'node:path'
import { chromium } from 'playwright'
import { DatabaseSync } from 'node:sqlite'
import { mock } from 'node:test'
import { loginToStats } from '../cloudflare/stats/auth-fixture.mjs'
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
// Use a real signed session for the report fixture. The login UI and cookie
// lifecycle are exercised by stats-auth-browser.mjs over intercepted HTTPS.
const report = await loginToStats({ mock }, env)
const mimetypes = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml' }
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'https://www.ermao.net')
    if (url.pathname === '/stats/api/session') {
      res.writeHead(204)
      res.end()
      return
    }
    if (url.pathname === '/stats/api') {
      const api = await report(url.searchParams)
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
  for (const [width, locale, route] of [[1536, 'zh-CN', '/stats/'], [1280, 'zh-CN', '/stats/'], [1024, 'en-US', '/en/stats/'], [390, 'zh-CN', '/stats/']]) {
    const browserContext = await browser.newContext({ viewport: { width, height: 900 }, locale, timezoneId: 'America/Los_Angeles' })
    browserContext.setDefaultTimeout(9000)
    console.log('Dashboard checks:', width, locale)
    // Keep the fixture entirely local, including any optional integrations in the theme.
    await browserContext.route('**/*', route => new URL(route.request().url()).origin === address
      ? route.continue() : route.abort('blockedbyclient'))
    const page = await browserContext.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const todayInitial = page.waitForResponse(response => response.url().includes('period=today&detail=1'))
    await page.goto(address + route)
    assert.equal((await todayInitial).status(), 200)
    await page.locator('[data-series-slots]').waitFor()
    if (await page.locator('[data-series-slots="25"]').count()) await page.locator('button[data-mode="time"]').click()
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
    await page.evaluate(theme => document.documentElement.setAttribute('data-theme', theme), width < 500 ? 'dark' : 'light')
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
    assert.equal(await page.locator('[data-series-slots]').getAttribute('data-series-slots'), '7')
    assert.equal(await page.locator('.article-change strong').textContent(), '−6')
    assert.equal(await page.locator('[data-series-total]').getAttribute('data-series-total'), '4')
    assert.ok(await page.getByText('google.com', { exact: true }).isVisible())
    assert.ok(await page.locator('.period-comparison').isVisible())
    const rank = page.locator('.ranking-switch')
    const networkFree = []
    const captureSwitch = request => { if(request.url().includes('/stats/api')) networkFree.push(request.url()) }
    page.on('request', captureSwitch)
    await rank.getByRole('button', {name: locale === 'zh-CN' ? '下降' : 'Falling', exact:true}).click()
    assert.equal(await page.locator('.movement-list .falling').textContent(), '−6')
    const headline = page.locator('.movement-list li a').first()
    assert.equal(await headline.getAttribute('title'), await headline.textContent())
    assert.deepEqual(await headline.evaluate(el => {
      const style = getComputedStyle(el)
      return [style.whiteSpace, style.textOverflow]
    }), ['nowrap', 'ellipsis'])
    await headline.focus()
    assert.ok(await page.locator('.full-title').isVisible())
    const tags = page.locator('.article-section .tag-details')
    await headline.press('Escape')
    assert.equal(await page.locator('.full-title').count(), 0)
    const density = await tags.locator('.tag-grid').evaluate(el => ({
      wrap: getComputedStyle(el).flexWrap,
      count: el.children.length,
      rowHeights: [...el.children].map(li => li.getBoundingClientRect().height),
      overflow: el.scrollWidth > el.clientWidth + 1,
    }))
    assert.equal(density.wrap, 'wrap')
    assert.ok(density.count > 0 && density.rowHeights.every(h => h <= 45))
    assert.equal(density.overflow, false)
    assert.deepEqual(networkFree, [])
    page.off('request', captureSwitch)
    if (process.env.STATS_SCREENSHOT_DIR) {
      if (width < 500) await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
      await page.locator('.article-section').screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `hotspots-${width}.png`)})
      await page.screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `stats-${width}.png`)})
    }
    const next = new Date(now.current.end + 8*3600000 - 86400000).toISOString().slice(0,10)
    const prev = new Date(now.current.end + 8*3600000 - 2*86400000).toISOString().slice(0,10)
    await page.getByRole('button', {name: locale === 'zh-CN' ? '自定义' : 'Custom', exact:true}).click()
    await page.locator('input[type=date]').nth(0).fill(prev)
    await page.locator('input[type=date]').nth(1).fill(next)
    const requested = page.waitForResponse(response => {
      const url = new URL(response.url())
      return url.pathname === '/stats/api' && url.searchParams.get('from') === prev && url.searchParams.get('through') === next
    })
    await page.getByRole('button', { name: locale === 'zh-CN' ? '查询' : 'Apply', exact: true }).click()
    assert.equal((await requested).status(), 200)
    await page.locator('[data-series-slots="48"]').waitFor()
    assert.equal(await page.locator('[data-series-total]').getAttribute('data-series-total'), '4')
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
        const curves = paths.get(args[0] || this)
        if (curves?.length && this.canvas.closest('.trend-card')) window.trendTrace[this.strokeStyle] = curves
        return stroke.apply(this, args)
      }
    })
    const dayStart = Date.parse('2026-12-13T16:00:00Z')
    const hours = (date, counts) => counts.map((count, i) => ({
      label: date + ' ' + String(i).padStart(2, '0') + ':00', count,
    }))
    const measured = hours('2026-12-14', [215,145,124,106,69,51,86,114,190,245,340,385,370,320,371,429])
    const yesterday = hours('2026-12-13', [260,220,162,138,100,80,44,76,124,226,250,290,230,200,213,297,301,249,211,269,290,320,390,380])
    await fixture.route('**/stats/api?**', route => {
      const previous = new URL(route.request().url()).searchParams.has('from')
      const timeSeries = previous ? yesterday : measured
      const match = yesterday.slice(0,16)
      const sources = previous ? {external:[], internal:0, otherExternal:0, unknown:timeSeries.reduce((sum,r)=>sum+r.count,0)}
        : {external:[{name:'google.com',count:620},{name:'bing.com',count:368},{name:'baidu.com',count:176},
            {name:'github.com',count:104},{name:'reddit.com',count:72},{name:'duckduckgo.com',count:39},{name:'zhihu.com',count:21}],
          internal:720,otherExternal:80,unknown:1360}
      const rows = [
        {path:'/blog/freeappleid/',current:1115,previous:915},
        {path:'/posts/vpn/',current:999,previous:567},
        {path:'/blog/flybit/',current:128,previous:230},
        {path:'/article/0gematwc/',current:262,previous:517},
        {path:'/article/z747kgjd/',current:372,previous:180},
        {path:'/blog/9esim/',current:73,previous:55},
      ]
      const movement={rising:[rows[1],rows[0],rows[4],rows[5]],falling:[rows[3],rows[2]]}
      return route.fulfill({json: {
        total: timeSeries.reduce((sum, row) => sum + row.count, 0), timeSeries,
        range: { start: previous ? dayStart - 86400000 : dayStart, end: previous ? dayStart : dayStart + 16 * 3600000 },
        meta: { timeZone: 'Asia/Shanghai', generatedAt: dayStart + 16 * 3600000 + 20 * 60000 },
        sources,
        ...(previous ? {} : { previousPeriod:{total:match.reduce((sum,r)=>sum+r.count,0),timeSeries:match,range:{start:dayStart-86400000,end:dayStart-8*3600000}},
          articleMovement:movement, articleTagsInput:{pages:rows,pathCount:rows.length},
          countries: [["CN",1705],["US",495],["JP",268],["SG",244],["DE",198],["GB",128],["CA",112],["AU",99],["HK",73],["IN",62],["BR",41],["TW",31],["NL",29],["FR",25],["KR",20],["ZA",17],["AE",13]].map(([country,count]) => ({country,count})),
          cities: [['CN','Shanghai',428],['CN','Beijing',372],['CN','Shenzhen',296],['CN','Chengdu',195],['CN','Wuhan',149],
            ['US','Los Angeles',124],['US','New York',108],['JP','Tokyo',101],['CN','Hangzhou',81],['DE','Berlin',53]]
            .map(([country,city,count]) => ({country,city,count})),
          uas: [['Chrome',1874],['Safari',684],['Edge',463],['Firefox',337],['Opera',145],['Other',57]]
            .map(([ua_group,count]) => ({ua_group,count})) }),

      }})
    })
    const fixtureErrors = []
    fixture.on('pageerror', error => fixtureErrors.push(error.message))
    await fixture.goto(address + route)
    const fixtureTrend = fixture.locator('[data-series-forecast="true"]')
    await fixtureTrend.waitFor()
    // Wait for both Vue's CSS variables and the canvas repaint, not just the
    // theme attribute. Clear old traces when switching back to a prior color.
    const switchTheme = async theme => {
      const previous = await fixture.evaluate(theme => {
        const html = document.documentElement
        const oldColor = document.querySelector('.trend-card').style.getPropertyValue('--actual').trim()
        if (html.dataset.theme === theme || !html.dataset.theme && theme === 'light') return null
        window.trendTrace = {}
        html.dataset.theme = theme
        return oldColor
      }, theme)
      await fixture.waitForFunction(oldColor => {
        const palette = getComputedStyle(document.querySelector('.stats-dashboard'))
        const line = palette.getPropertyValue('--line-today').trim()
        const forecast = palette.getPropertyValue('--line-forecast').trim()
        const card = document.querySelector('.trend-card')
        return line && line !== oldColor && card.style.getPropertyValue('--actual').trim() === line
          && window.trendTrace[line]?.length && window.trendTrace[forecast]?.length
      }, previous)
    }
    await switchTheme('light')
    await fixture.waitForFunction(() => {
      const palette = getComputedStyle(document.querySelector('.stats-dashboard'))
      const actual = window.trendTrace[palette.getPropertyValue('--line-today').trim()]?.at(-1)
      const forecast = window.trendTrace[palette.getPropertyValue('--line-forecast').trim()]?.[0]
      // Both control handles have the measured turning point's height,
      // giving the visible solid and dotted strokes the same tangent.
      return actual && forecast && Math.abs(actual[3] - actual[5]) < 0.01
        && Math.abs(forecast[1] - actual[5]) < 0.01
    })
    // Sample the actual pixels below the join. Ignore the occasional horizontal
    // grid stroke by taking the median of each short column.
    const checkFade = async () => {
      const sample = await fixtureTrend.locator('canvas').evaluate(canvas => {
        const palette = getComputedStyle(canvas.closest('.stats-dashboard'))
        const curves = window.trendTrace[palette.getPropertyValue('--line-today').trim()]
        const [, , , , x, y] = curves.at(-1)
        const step = x - curves.at(-2)[4]
        const ctx = canvas.getContext('2d')
        const ratio = canvas.width / canvas.clientWidth
        const alpha = offset => {
          const pixel = Math.floor((x + offset) * ratio)
          const values = ctx.getImageData(pixel, Math.floor((y + 20) * ratio), 1, 7).data
          return [3,7,11,15,19,23,27].map(i => values[i]).sort((a, b) => a-b)[3]
        }
        return [-1.65 * step, -.8 * step, -4, 5].map(alpha)
      })
      const [body, middle, last, forecast] = sample
      assert.ok(body > middle && middle > last && last <= 4 && forecast <= 2,
        'Expected measured fill to fade out before the forecast, got alpha ' + sample)
    }
    await checkFade()
    assert.equal(await fixtureTrend.getAttribute('data-series-total'), '3560')
    assert.equal(await fixture.locator('button.key-forecast').getAttribute('aria-pressed'), 'true')
    if (process.env.STATS_SCREENSHOT_DIR) {
      await fixture.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0) })
      assert.equal(await fixture.locator('.total-value strong').textContent(), '3,560')
      for (const theme of ['light', 'dark']) {
        await switchTheme(theme)
        const filename = (theme === 'dark' ? 'dashboard-dark-' : 'dashboard-') + width + '.png'
        await fixture.screenshot({ path: join(process.env.STATS_SCREENSHOT_DIR, filename), animations: 'disabled' })
      }
      await switchTheme('light')
    }
    const readoutRequests = []
    fixture.on('request', request=>{ if (request.url().includes('/stats/api')) readoutRequests.push(request.url()) })
    const selector=fixture.locator('.time-inspector select')
    assert.equal(await selector.inputValue(), '7')
    assert.equal(await fixture.locator('[data-readout="actual"]').textContent(), '800')
    assert.equal(await fixture.locator('[data-readout="forecast"]').textContent(), '—')
    await fixture.locator('.time-inspector button').last().click()
    assert.equal(await selector.inputValue(), '8')
    assert.equal(await fixture.locator('[data-readout="actual"]').textContent(), '—')
    assert.equal(await fixture.locator('[data-readout="previous"]').textContent(), '550')
    assert.equal(await fixture.locator('[data-readout="forecast"]').textContent(), '673')
    await selector.focus()
    await selector.press('ArrowUp')
    assert.equal(await selector.inputValue(), '7')
    if (width >= 960) {
      const chart = fixture.locator('.trend-card canvas')
      const point = await chart.boundingBox()
      await chart.hover({position:{x:point.width * 0.9,y:point.height * 0.5}})
      assert.ok(Number(await selector.inputValue()) >= 9, 'desktop mouse movement should change the inspector slot')
      assert.equal(await fixture.locator('[data-readout="actual"]').textContent(), '—')
      await selector.selectOption('7')
      const desktop = await fixture.locator('.stats-dashboard').evaluate(el=>({
        width:el.getBoundingClientRect().width, left:el.getBoundingClientRect().left,
        right:el.getBoundingClientRect().right, viewport:document.documentElement.clientWidth,
        top:el.querySelector('.overview-card').getBoundingClientRect().top,
        geoTop:el.querySelector('.region-section').getBoundingClientRect().top,
        rankTop:el.querySelector('.article-section').getBoundingClientRect().top,
        title:document.querySelector('.vp-doc-title').getBoundingClientRect().left,
      }))
      assert.ok(desktop.width >= 900 && desktop.left >= 0 && desktop.right <= desktop.viewport, JSON.stringify(desktop))
      assert.ok(Math.abs(desktop.left + desktop.right - desktop.viewport) <= 2, 'Dashboard should be centered')
      assert.ok(Math.abs(desktop.left - desktop.title) <= 2, 'Page title should align with content')
      assert.ok(desktop.top < 170 && desktop.geoTop < 580 && desktop.rankTop < 900, JSON.stringify(desktop))
    }
    assert.deepEqual(readoutRequests, [])
    assert.match(await fixture.locator('.headline-top .range-badge').textContent(), /16:00/)
    assert.equal(await fixture.locator('.article-change strong').textContent(), '+432')
    assert.equal(await selector.inputValue(), '7')
    await fixture.locator('.ranking-switch button').nth(1).click()
    await switchTheme('dark')
    assert.equal(await selector.inputValue(), '7', 'Theme changes must keep the last keyboard selection')
    await checkFade()
    assert.equal(await fixture.locator('.ranking-switch button').nth(1).getAttribute('aria-pressed'), 'true')
    await fixture.locator('.ranking-switch button').first().click()
    await switchTheme('light')
    assert.equal(await fixture.locator('.total-value strong').textContent(), '3,560')
    assert.match(await fixture.locator('.period-comparison').textContent(), /2,910\s*\+650\s*\+22\.3%/)
    assert.ok(!/已识别搜索|主要已知来源|Recognized search|Top known source/.test(await fixture.locator('.stats-dashboard').textContent()))
    for (const section of ['.source-section', '.region-section', '.browser-section', '.about-stats']) {
      assert.ok(await fixture.locator(section).isVisible())
    }
    assert.equal(await fixture.locator('.source-section .domain-list li:first-child strong').textContent(), '620')
    assert.equal(await fixture.locator('.stats-dashboard details').count(), 0)
    const iconParts = fixture.locator('.domain-list .report-icon use, .browser-key .report-icon use')
    assert.equal(await iconParts.count(), 13)
    await fixture.waitForFunction(() => [...document.querySelectorAll('.report-icon use')]
      .every(el => el.getBBox().width > 0 && el.getBBox().height > 0))
    const marks = await iconParts.evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))
    assert.equal(new Set(marks.map(href => href.split('#')[0])).size, 1)
    assert.ok(marks.every(href => new URL(href, address).origin === address))
    assert.match(await fixture.locator('.domain-list li:first-child use').getAttribute('href'), /#google$/)
    assert.match(await fixture.locator('.browser-key button').nth(1).locator('use').getAttribute('href'), /#safari$/)
    assert.ok(await fixture.locator('.browser-key button span').evaluateAll(names =>
      names.every(name => name.scrollWidth <= name.clientWidth + 1)), 'Browser labels must fit beside their icons')
    const longDomainFits = await fixture.locator('.source-section li').first().evaluate(row => {
      const sample = row.cloneNode(true)
      sample.querySelector('span').textContent = 'a-long-referrer-subdomain-for-wrapping.example.org'
      row.after(sample)
      const count = sample.querySelector('strong')
      const fits = sample.scrollWidth <= sample.clientWidth + 1 && count.scrollWidth <= count.clientWidth + 1
      sample.remove()
      return fits
    })
    assert.ok(longDomainFits, 'Long domain names must wrap without squeezing the counts')
    assert.equal(await fixture.locator('.geo-ranking li').count(), 5)
    assert.ok(await fixture.locator('.geo-dot').count() > 5)
    assert.equal(await fixture.locator('.ring-piece').count(), 6)
    assert.equal(await fixture.locator('.ring-center strong').textContent(), '52.6%')
    const beforeCharts = readoutRequests.length
    const chooseView = key => fixture.locator('button[data-mode="' + key + '"]').click()
    const reading = key => fixture.locator('[data-readout="' + key + '"]').textContent()
    await chooseView('running')
    assert.equal(await selector.locator('option').count(), 25)
    assert.equal(await selector.inputValue(), '16')
    assert.equal(await reading('actual'), '3,560')
    assert.equal(await reading('previous'), '2,910')
    assert.equal(await reading('forecast'), '—')
    assert.equal(await fixture.locator('.gap-readout strong').textContent(), '+650')
    await fixture.locator('.change-summary button').first().click()
    assert.equal(await selector.inputValue(), '6')
    assert.equal(await fixture.locator('.gap-readout strong').textContent(), '−250')
    await fixture.locator('.change-summary button').last().click()
    assert.equal(await selector.inputValue(), '11')
    assert.equal(await reading('actual'), '1,685')
    assert.equal(await reading('previous'), '1,680')
    assert.equal(await fixture.locator('.gap-readout strong').textContent(), '+5')
    await selector.selectOption('18')
    assert.equal(await fixture.locator('.gap-readout strong').count(), 0)
    assert.equal(await reading('actual'), '—')
    assert.equal(await reading('previous'), '3,460')
    assert.equal(await reading('forecast'), '4,233')
    await chooseView('change')
    assert.equal(await selector.locator('option').count(), 16)
    assert.equal(await selector.inputValue(), '14')
    assert.equal(await selector.locator('option:checked').textContent(), '14:00–15:00')
    assert.equal(await fixture.locator('.change-readout strong').textContent(), '+158')
    assert.deepEqual(await fixture.locator('.gross-change b').allTextContents(), ['900','250'])
    await fixture.locator('.change-summary button').last().click()
    assert.equal(await selector.inputValue(), '1')
    assert.equal(await fixture.locator('.change-readout strong').textContent(), '−75')
    await selector.press('ArrowUp')
    assert.equal(await selector.inputValue(), '0')
    assert.equal(await fixture.locator('.change-readout strong').textContent(), '−45')
    if (width >= 960) {
      const bars = fixture.locator('.trend-card canvas')
      const box = await bars.boundingBox()
      await bars.hover({position:{x:box.width * .83,y:box.height * .5}})
      await fixture.waitForFunction(() => Number(document.querySelector('.time-inspector select').value) >= 11)
    }
    await chooseView('time')
    assert.equal(await selector.locator('option').count(), 12)
    assert.equal(await selector.inputValue(), '7')
    const breakdown = fixture.locator('.insights-dialog[open]')
    await fixture.locator('.open-breakdown').click()
    assert.ok(await breakdown.isVisible())
    const steps = breakdown.locator('.steps button')
    assert.equal(await steps.count(), 6)
    assert.equal(await steps.first().locator('b').textContent(), '+432')
    assert.equal(await breakdown.locator('.remaining-value').textContent(), '+218')
    assert.equal(await breakdown.locator('.waterfall-total b').textContent(), '+650')
    await steps.nth(1).focus()
    assert.equal(await breakdown.locator('.remaining-value').textContent(), '+905')
    await steps.last().click()
    assert.equal(await breakdown.locator('.remaining-value').textContent(), '+467')
    await fixture.keyboard.press('Escape')
    await breakdown.waitFor({state:'hidden'})
    await fixture.locator('.row-detail').first().click()
    assert.equal(await breakdown.locator('.remaining-value').textContent(), '+450')
    await breakdown.locator('.icon-button').click()
    await fixture.locator('.article-search').click()
    const filter = fixture.locator('.article-controls input')
    assert.ok(await filter.evaluate(el=>el===document.activeElement))
    await filter.fill(' /posts/VPN/ ')
    assert.equal(await fixture.locator('.ranked-list li').count(), 1)
    assert.equal(await fixture.locator('.ranked-list .delta-count').textContent(), '+432')
    await filter.fill('no-article-matches-this')
    assert.equal(await fixture.locator('.ranked-list li').count(), 0)
    await filter.press('Escape')
    assert.equal(await fixture.locator('.ranked-list li').count(), 6)
    const tagButton = fixture.locator('.tag-choice').filter({hasText:'小火箭'}).first()
    await tagButton.click()
    assert.equal(await fixture.locator('.ranked-list li').count(), 2)
    await fixture.locator('.chosen-filter').click()
    assert.equal(await fixture.locator('.ranked-list li').count(), 6)
    assert.equal(await fixture.locator('.geo-ranking strong small').first().textContent(), '47.9%')
    assert.equal(readoutRequests.length,beforeCharts, 'insights must use the loaded report')
    await fixture.locator('.browser-key button').nth(1).focus()
    assert.equal(await fixture.locator('.ring-center span').textContent(), 'Safari')
    assert.equal(await fixture.locator('.ring-center strong').textContent(), '19.2%')
    await fixture.locator('.browser-key button').first().focus()
    const pagination = fixture.locator('.region-section .geo-pages button')
    assert.ok(await pagination.first().isDisabled())
    await pagination.last().click()
    assert.equal(await fixture.locator('.geo-ranking').getAttribute('start'), '6')
    assert.match(await fixture.locator('.geo-ranking li').first().textContent(), /128/)
    await pagination.first().click()
    assert.equal(await fixture.locator('.geo-ranking').getAttribute('start'), '1')
    // Scrolling a ranking under the pointer also selects countries by hover.
    // Use explicit keyboard selection when checking the country-to-city link.
    await fixture.mouse.move(5, 5)
    const mapModes = fixture.locator('.geo-switch button')
    await fixture.locator('.geo-ranking button').first().focus()
    await mapModes.last().press('Enter')
    assert.equal(await fixture.locator('.city-filter').inputValue(), 'CN')
    assert.match(await fixture.locator('.geo-ranking li').first().textContent(), /428/)
    assert.equal(await fixture.locator('.geo-ranking strong small').first().textContent(), '12%')
    await fixture.locator('.geo-ranking button').nth(1).focus()
    assert.match(await fixture.locator('.map-label.selected').textContent(), /372/)
    await fixture.locator('.city-filter').selectOption('US')
    assert.equal(await fixture.locator('.geo-ranking li').count(), 2)
    await mapModes.first().click()
    assert.match(await fixture.locator('.geo-ranking li').first().textContent(), /1,705/)
    await fixture.mouse.move(5, 5)
    await fixture.locator('.geo-ranking button').nth(1).focus()
    await mapModes.last().press('Enter')
    assert.equal(await fixture.locator('.city-filter').inputValue(), 'US')
    await mapModes.first().click()
    assert.equal(readoutRequests.length,beforeCharts)
    assert.equal(await fixture.locator('.change-chart li.positive').count(), 3)
    assert.equal(await fixture.locator('.change-chart li.negative').count(), 2)
    const firstRow = fixture.locator('.ranked-list li').first()
    assert.equal(await firstRow.locator('.current-count').textContent(), '1,115')
    assert.equal(await firstRow.locator('.delta-count').textContent(), '+200')
    assert.ok(await fixture.locator('.tag-chip').count() >= 3)
    assert.equal(await fixture.locator('.overview-card').evaluate(el=>el.scrollWidth > el.clientWidth + 1), false)
    assert.equal(await fixture.locator('.stats-dashboard').evaluate(el=>el.scrollWidth > el.clientWidth + 1), false)
    if (process.env.STATS_SCREENSHOT_DIR) {
      await fixture.mouse.move(5, 5)
      await selector.selectOption('7')
      await fixture.evaluate(async () => { document.activeElement.blur(); window.scrollTo(0, 0); await document.fonts.ready })
      await fixture.screenshot({path: join(process.env.STATS_SCREENSHOT_DIR, `preview-${width}.png`), animations:'disabled'})
    }
    await fixture.locator('button.key-forecast').click()
    assert.equal(await fixture.locator('button.key-forecast').getAttribute('aria-pressed'), 'false')
    assert.equal(await fixture.locator('[data-readout=forecast]').count(),0)
    assert.equal(await fixture.locator('button.key-actual').getAttribute('aria-pressed'), 'true')
    const savedTotal = await fixture.locator('.total-value strong').textContent()
    await fixture.route('**/stats/api?**', route => route.fulfill({status:503,json:{error:'fixture outage'}}))
    const failedRequest = fixture.waitForResponse(r=>r.url().includes('period=7d')&&r.status()===503)
    await fixture.getByRole('button',{name: locale === 'zh-CN' ? '7 天' : '7 days', exact:true}).click()
    await failedRequest
    await fixture.locator('.inline-notice').waitFor()
    assert.equal(await fixture.locator('.total-value strong').textContent(),savedTotal)
    assert.equal(await fixture.getByRole('button',{name:locale === 'zh-CN' ? '今天' : 'Today',exact:true}).getAttribute('aria-pressed'),'true')
    assert.deepEqual(fixtureErrors, [])
    await browserContext.close()
  }
} finally { await browser.close(); server.close(); database.close() }
console.log('Stats desktop and phone: Beijing hours, cumulative and signed changes, article breakdown, search, tags, maps, accessible controls and matched totals.')
