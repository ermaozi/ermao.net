// Verify the built site's shared comparison components without contacting third parties.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { request } = require('node:http')
const { mkdirSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { chromium } = require('playwright')
const quotes = require('../docs/.vuepress/data/airport-quotes.json')

const port = 4174
const base = `http://127.0.0.1:${port}`
const output = resolve('artifacts/airport-summary')
const compactText = text => text.replace(/\s+/gu, '')
const delay = ms => new Promise(done => setTimeout(done, ms))
// A HEAD probe avoids leaving a large HTML response unread in Node's fetch parser.
const ready = () => new Promise((resolve, reject) => {
  const req = request(base, { method: 'HEAD' }, res => {
    res.resume()
    res.statusCode === 200 ? resolve() : reject(new Error(`Preview HTTP ${res.statusCode}`))
  })
  req.on('error', reject)
  req.setTimeout(2000, () => req.destroy(new Error('Preview readiness timeout')))
  req.end()
})

async function main() {
  mkdirSync(output, { recursive: true })
  const server = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', 'docs/.vuepress/dist'], { stdio: 'ignore' })
  let browser
  const results = []
  try {
    for (let i = 0; ; i++) {
      try { await ready(); break }
      catch (error) { if (i === 30) throw error; await delay(200) }
    }
    browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
    // Coupon index: real rendered cards, order, referral links, narrow layout and dark mode.
    // Source-derived expectations allow ordinary offer-expiry maintenance without hardcoding today's count.
    const couponSources = [
      ['zh', '/article/23w1svxa/', 'docs/blog/文档/各大机场优惠券汇总.md'],
      ['en', '/en/article/23w1svxa/', 'docs/en/blog/guides/各大机场优惠券汇总.md'],
    ]
    let zhCouponCodes
    for (const [language, path, sourcePath] of couponSources) {
      const md = require('node:fs').readFileSync(sourcePath, 'utf8')
      const expected = [...md.matchAll(/<li data-coupon-code="([^"]+)" data-discount="([^"]+)">/g)]
        .map(match => ({ code: match[1], discount: match[2] }))
      const expectedLinks = [...md.matchAll(/<a class="ny-coupon-go"[^>]*href="([^"]+)"[^>]*>/g)]
        .map(match => match[1].replaceAll('&amp;', '&'))
      assert.ok(expected.length > 0 && expected.length === expectedLinks.length, 'Coupon source entries and destinations must match')
      assert.equal(new Set(expected.map(row => row.code)).size, expected.length, 'No duplicate current coupon codes')
      const numeric = expected.map(row => Number(row.discount)).filter(Number.isFinite)
      assert.ok(numeric.every((value, i) => i === 0 || numeric[i - 1] >= value), 'Largest coupon discount first')
      if (language === 'zh') zhCouponCodes = expected
      else assert.deepEqual(expected, zhCouponCodes, 'Both languages must use the same coupon order and discounts')
      for (const [width, scheme] of [[320, 'light'], [390, 'light'], [768, 'light'], [1440, 'light'], [390, 'dark']]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: scheme })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        await page.goto(`${base}${path}`, { waitUntil: 'networkidle' })
        const cards = page.locator('.ny-coupon-grid > li')
        await cards.first().waitFor()
        const actual = await cards.evaluateAll(items => items.map(el => ({
          code: el.getAttribute('data-coupon-code'), discount: el.getAttribute('data-discount'),
          text: el.querySelector('code')?.textContent,
          href: el.querySelector('a.ny-coupon-go')?.getAttribute('href'),
          rel: el.querySelector('a.ny-coupon-go')?.getAttribute('rel')?.split(/\s+/),
          deadline: el.querySelector('.ny-coupon-deadline')?.textContent,
          terms: el.querySelector('.ny-coupon-terms')?.textContent,
          visible: el.getBoundingClientRect().height > 0,
          overflow: el.scrollWidth > el.clientWidth + 2,
        })))
        assert.deepEqual(actual.map(({code, discount}) => ({ code, discount })), expected, `${language}/${width}: coupon codes and order`)
        assert.deepEqual(actual.map(row => row.href), expectedLinks, `${language}/${width}: exact referral destinations`)
        assert.ok(actual.every(row => row.visible && !row.overflow && row.text === row.code && row.deadline && row.terms && ['sponsored', 'nofollow', 'noopener'].every(x => row.rel?.includes(x))), 'Cards must show code, terms and deadline without overflow; links retain referral disclosure attributes')
        const layout = await page.locator('.ny-coupon-grid').first().evaluate(el => ({
          display: getComputedStyle(el).display,
          columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
          width: el.clientWidth, documentOverflow: document.documentElement.scrollWidth > innerWidth + 2,
        }))
        assert.equal(layout.display, 'grid')
        assert.ok(!layout.documentOverflow, `${language}/${width}: document must not scroll sideways`)
        if (width <= 390) assert.equal(layout.columns, 1, 'Phone must use one column')
        if (width === 1440) assert.ok(layout.columns >= 2, 'Desktop should use at least two columns')
        const archived = page.locator('details').filter({ hasText: language === 'zh' ? 'FapDSWLV' : 'FapDSWLV' })
        assert.equal(await archived.count(), 1, 'Historical archive remains a single disclosure')
        assert.equal(await archived.evaluate(el => el.open), false, 'Historical offers stay folded')
        // Review the initial viewport, not just a scrolled capture. The first
        // mobile coupon should be visible without navigating past a long hero.
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        const firstTop = await cards.first().evaluate(el => Math.round(el.getBoundingClientRect().top))
        if (width === 390) assert.ok(firstTop < 690, `${language}/${scheme}: first coupon should be on the initial phone viewport, got ${firstTop}px`)
        await page.screenshot({ path: resolve(output, `${language}-coupon-${width}-${scheme}.png`) })
        await cards.first().evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 78, behavior: 'instant' }))
        await page.screenshot({ path: resolve(output, `${language}-coupon-cards-${width}-${scheme}.png`) })
        results.push({ language, width, kind: 'coupon-index', scheme, codes: expected.length, firstTop, columns: layout.columns, documentOverflow: layout.documentOverflow, errors: [] })
        await page.close()
      }
    }
    // Friends: original success, site icon fallback, and all remote icons failing.
    // Use local fixtures so these checks never contact third-party websites.
    for (const language of ['zh', 'en']) {
      for (const width of [390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        const avatarRequests = []
        page.on('requestfailed', req => { if (req.url().includes('sellvpn.net')) avatarRequests.push(['failed', req.url(), req.failure()?.errorText]) })
        page.on('response', res => { if (res.url().includes('sellvpn.net')) avatarRequests.push(['response', res.url(), res.status()]) })
        await page.route('**/*', async route => {
          const url = route.request().url()
          if (url.includes('sellvpn.net')) avatarRequests.push(['route', url])
          if (url.startsWith(`${base}/`)) return route.continue()
          // Playwright 1.56's Request._isFavicon treats URLs ending in
          // /favicon.ico as browser favicons and aborts them before route().
          // The production ICO-first order is unit-tested; here exercise the
          // next website-owned icon using an interceptable SVG fixture.
          if (['https://github.com/pengzhanbo.png', 'https://sellvpn.net/favicon.svg'].includes(url)) {
            return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="blue"/></svg>' })
          }
          return route.abort()
        })
        await page.goto(`${base}${language === 'en' ? '/en' : ''}/friends/`, { waitUntil: 'networkidle' })
        const card = href => page.locator('.vp-friend').filter({ has: page.locator(`a[href="${href}"]`) })
        const checks = [
          ['https://github.com/pengzhanbo', 'https://github.com/pengzhanbo.png'],
          ['https://sellvpn.net/', 'https://sellvpn.net/favicon.svg'],
          ['https://www.nxcoding.com/', `${base}/images/friend-avatar-placeholder.svg`],
        ]
        for (const [href, expectedSrc] of checks) {
          const item = card(href)
          assert.equal(await item.count(), 1, href)
          const image = item.locator('.avatar img')
          await image.scrollIntoViewIfNeeded()
          try {
            await page.waitForFunction(({ href, expectedSrc }) => {
              const card = Array.from(document.querySelectorAll('.vp-friend')).find(el => el.querySelector('a.title')?.getAttribute('href') === href)
              const img = card?.querySelector('.avatar img')
              return img && img.src === expectedSrc && img.complete && img.naturalWidth > 0
            }, { href, expectedSrc }, { timeout: 15000 })
          } catch (error) {
            const observed = await image.evaluate(el => ({ src: el.src, complete: el.complete, naturalWidth: el.naturalWidth, visibility: getComputedStyle(el).visibility }))
            throw new Error(`Avatar ${language}/${width}/${href}: expected ${expectedSrc}, observed ${JSON.stringify(observed)}; network ${JSON.stringify(avatarRequests)}`, { cause: error })
          }
        }
        assert.equal(await card('https://sellvpn.net/').locator('a.title').innerText(), 'SellVPN')
        const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        if (documentOverflow) {
          console.error('Friend page overflowing nodes', await page.evaluate(() => Array.from(document.querySelectorAll('.vp-friends, .vp-friends *')).filter(el => el.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(el).position !== 'fixed').slice(0, 12).map(el => ({ tag: el.tagName, cls: String(el.className).slice(0, 100), right: Math.round(el.getBoundingClientRect().right), scroll: el.scrollWidth, client: el.clientWidth }))))
        }
        results.push({ language, width, kind: 'friends-avatar', errors: [], documentOverflow })
        await page.locator('.vp-friends').screenshot({ path: resolve(output, `${language}-friends-${width}.png`) })
        await page.close()
      }
    }
    for (const language of ['zh', 'en']) {
      for (const width of [320, 390, 719, 720, 960, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        for (const kind of ['comparison', 'cards']) {
          const path = `${language === 'en' ? '/en' : ''}/${kind === 'comparison' ? 'posts/vpn/' : 'airport/'}`
          await page.goto(`${base}${path}`, { waitUntil: 'networkidle' })
          await page.locator(kind === 'comparison' ? '.airport-ranking-table' : '.airport-card-grid').first().waitFor()
          const disclosure = page.locator('details.airport-deferred')
          assert.equal(await disclosure.count(), 1)
          assert.equal(await disclosure.evaluate(el => el.open), false, 'Secondary entries must be collapsed initially')
          if (kind === 'comparison') {
            assert.equal(await page.locator('.airport-ranking-table tbody tr:visible').count(), language === 'zh' ? 57 : 56)
            assert.equal(await disclosure.locator('.airport-ranking-table tbody tr').count(), language === 'zh' ? 16 : 15)
            const top = await page.locator('.airport-ranking-table tbody tr:visible .airport-ranking-name a').evaluateAll(links => links.slice(0,5).map(link => link.getAttribute('href')))
            assert.deepEqual(top, ['#flybit','#xsus','#xxyun','#网际快车','#cocoduck'])
            const visibleIds = await page.locator('.airport-ranking-table tbody tr:visible .airport-ranking-name a').evaluateAll(links => links.map(link => link.getAttribute('href')))
            const twilightIndex = visibleIds.indexOf('#twilight')
            assert.ok(twilightIndex > 0, 'Restored Twilight entry is visible')
            assert.deepEqual(visibleIds.slice(twilightIndex - 1, twilightIndex + 2), ['#liulianyun','#twilight','#山水云'])
          } else {
            assert.equal(await page.locator('.airport-card:visible').count(), 45)
            assert.equal(await disclosure.locator('.airport-card').count(), 11)
          }
          const oldManEntry = disclosure.locator(kind === 'comparison' ? '.airport-ranking-table tbody tr' : '.airport-card').filter({
            has: page.locator('a[href="https://www.chattous.net/register?code=3OWtZ9Bi"]'),
          })
          assert.equal(await oldManEntry.count(), 1, 'OldMan VPN retained exactly once in deferred group')
          assert.equal(await oldManEntry.isVisible(), false, 'OldMan VPN is collapsed by default')
          await disclosure.locator('summary').click()
          assert.equal(await oldManEntry.isVisible(), true, 'OldMan VPN is available after expansion')
          assert.equal(await oldManEntry.locator('a[href="https://www.chattous.net/register?code=3OWtZ9Bi"]').getAttribute('rel'), 'sponsored nofollow noopener')
          const riskyLink = kind === 'comparison' ? disclosure.locator('tr:has(.airport-ranking-name a[href="#runway"])') : disclosure.locator('.airport-card').filter({ has: page.locator('a[href$="/blog/runway/"]') })
          assert.equal(await riskyLink.count(), 1)
          assert.equal(await riskyLink.locator('a[href*="www.runwayhz.com/#/register"]').count(), 0)
          if (kind === 'comparison') {
            const xunda = disclosure.locator('tr:has(.airport-ranking-name a[href="#迅达"])')
            assert.equal(await xunda.count(), 1)
            assert.equal(await xunda.locator('a[href*="sulianproxy.com/register"]').count(), 0)
          }
          const ermaoLink = 'a[href="https://v01.2maoyunaff.cc/#/register?code=6n2UaV1A"]'
          const ermaoEntry = page.locator(kind === 'comparison' ? '.airport-ranking-table tbody tr' : '.airport-card').filter({
            has: page.locator('a[href$="/blog/ermaoyun/"]'),
          })
          assert.equal(await ermaoEntry.count(), 1)
          assert.equal(await ermaoEntry.locator(ermaoLink).getAttribute('rel'), 'sponsored nofollow noopener')
          assert.doesNotMatch(await ermaoEntry.innerText(), /入口待核|Link under review/)
          if (kind === 'comparison') {
            if ([390, 1440].includes(width)) {
              for (const [id, price] of [
                ['阿达西', language === 'en' ? /CNY\s*3.*10\s*GB/s : /3元.*10\s*GB/s],
                ['网际快车', language === 'en' ? /CNY\s*24.*100\s*GB/s : /24元.*100\s*GB/s],
                ['冲上云霄', language === 'en' ? /Historical:.*CNY\s*10.*300\s*GB/s : /10元.*300\s*GB.*历史价.*2025-02-25/s],
              ]) {
                const entry = page.locator('.airport-ranking-table tbody tr').filter({
                  has: page.locator(`.airport-ranking-name a[href="#${id}"]`),
                })
                assert.equal(await entry.count(), 1)
                assert.match(await entry.innerText(), price)
                if (id === '冲上云霄') {
                  const detail = page.locator(`.airport-detail-item:has([id="${id}"])`)
                  assert.match(await detail.locator('thead').textContent(), language === 'en' ? /Historical price/ : /历史价/)
                  assert.equal(await detail.locator('tbody a').count(), 0)
                }
              }
            }
            const ermaoDetails = page.locator('.airport-detail-item:has(#二猫云)')
            assert.equal(await ermaoDetails.locator('.airport-detail-meta ' + ermaoLink).count(), 1)
            // English uses the source plans. Chinese archived rows have no purchase column.
            const ermaoArchived = language === 'zh' && !quotes['二猫云']
            const ermaoPurchases = ermaoArchived ? 0 : await ermaoDetails.locator('tbody tr').count()
            assert.equal(await ermaoDetails.locator('thead th:nth-child(2)').textContent(),
              language === 'en' ? 'Price' : ermaoArchived ? '历史价' : '价格')
            assert.equal(await ermaoDetails.locator('tbody a').count(), ermaoPurchases)
            assert.equal(await ermaoDetails.locator('tbody ' + ermaoLink).count(), ermaoPurchases)
            const weitu = page.locator('.airport-ranking-table tbody tr').filter({
              has: page.locator('.airport-ranking-name a[href="#唯兔云"]'),
            })
            const weituDetails = page.locator('.airport-detail-item:has(#唯兔云)')
            const expiry = language === 'en' ? /Non-expiring plan: Unknown/ : /不限时: 待核/
            assert.equal(await weitu.count(), 1)
            assert.equal(await weitu.locator(language === 'en' ? 'td[data-label="No expiry"] span' : 'td.finder-bool:nth-child(4) span').last().innerText(), language === 'en' ? 'Unknown' : '待核')
            assert.match(await weituDetails.locator('.airport-detail-meta').innerText(), expiry)
            assert.equal(await weituDetails.locator('.airport-detail-meta > a').first().getAttribute('href'),
              'https://a01.v2cvipaff.cc/#/?code=iaD6AgSx')
            assert.match(await weituDetails.locator('thead th:nth-child(2)').textContent(), language === 'en' ? /Historical price/i : /历史价/)
          }
          if (kind === 'comparison' && width < 720) {
            const detail = page.locator('.airport-detail-item').filter({ has: page.locator('#superbiu') })
            assert.equal(await detail.locator('.airport-plan-wrap').evaluate(el => getComputedStyle(el).contentVisibility), 'auto')
            // Exercise lazy rendering with the current Chinese plan or the English archive.
            const firstEntry = detail.locator(language === 'zh' ? '.airport-plan-table tbody tr:first-child' : '.airport-plan-history')
            // Lazy tables above us can change height during the scroll. Reacquire
            // the row after layout instead of holding a potentially detached node.
            await firstEntry.waitFor({ state: 'attached' })
            await page.waitForFunction(({ selector, expected }) => {
              const entry = document.getElementById('superbiu')?.closest('article')?.querySelector(selector)
              if (!entry) return false
              const { top, bottom } = entry.getBoundingClientRect()
              if (top < 0 || bottom > innerHeight) {
                entry.scrollIntoView({ block: 'center', behavior: 'instant' })
                return false
              }
              return entry.innerText.includes(expected)
            }, {
              selector: language === 'zh' ? '.airport-plan-table tbody tr:first-child' : '.airport-plan-history',
              expected: language === 'zh' ? '26元/月' : '2026-02-24',
            })
            // The exhaustive box checks below need all rows at once. An actual deep link exercises the full-layout fallback.
            await page.goto(`${base}${path}#superbiu`, { waitUntil: 'networkidle' })
            await page.waitForFunction(() => {
              const heading = document.querySelector(':target')
              if (heading?.id !== 'superbiu') return false
              const y = heading.getBoundingClientRect().top
              return y >= 0 && y < innerHeight
            })
            assert.equal(await detail.locator('.airport-plan-wrap').evaluate(el => getComputedStyle(el).contentVisibility), 'visible')
          }
          if (kind === 'comparison') {
            const filters = page.getByRole('search', { name: '筛选机场汇总表' })
            assert.equal(await filters.count(), language === 'zh' ? 1 : 0)
            if (language === 'zh') {
              await disclosure.locator('summary').click()
              const input = filters.getByRole('searchbox')
              const rows = page.locator('.airport-ranking-table tbody tr:visible')
              const oneTime = filters.getByLabel('有不限时包')
              const universal = filters.getByLabel('通用订阅')
              const details = await page.locator('.airport-detail-item > h3[id]').evaluateAll(nodes => nodes.map(node => node.id))
              assert.equal(details.length, 73)
              assert.equal(new Set(details).size, 73)
              assert.equal(details[55], 'punyo')
              assert.deepEqual(details.slice(35, 38), ['liulianyun', 'twilight', '山水云'])
              assert.deepEqual(details.slice(0, 5), ['flybit', 'xsus', 'xxyun', '网际快车', 'cocoduck'])
              const expectedRows = details.map((id, index) => ['#' + id, String(index + 1)])
              const assertFullList = async () => {
                assert.equal(await input.inputValue(), '')
                assert.equal(await oneTime.isChecked(), false)
                assert.equal(await universal.isChecked(), false)
                assert.equal(await page.locator('.ranking-empty').isVisible(), false)
                const wrapper = page.locator('.airport-ranking-wrap')
                assert.equal(await wrapper.getByRole('button', { name: /展开|收起/, includeHidden: true }).count(), 0)
                assert.equal(await rows.count(), 57)
                assert.equal(await disclosure.evaluate(el => el.open), false)
                assert.equal(await disclosure.locator('tbody tr').count(), 16)
                assert.ok(await page.locator('#price-source').isVisible())
                assert.ok(await rows.last().evaluate(row => {
                  const bottom = row.getBoundingClientRect().bottom
                  for (let el = row.parentElement; el; el = el.parentElement) {
                    if (el === document.body) break
                    if (getComputedStyle(el).overflowY !== 'visible' && bottom > el.getBoundingClientRect().bottom + 1) return false
                  }
                  return true
                }), 'The last provider must flow in the article without a clipped or scrolling table')
                const actual = await rows.evaluateAll(nodes => nodes.map(row => [
                  row.querySelector('.airport-ranking-name a').getAttribute('href'),
                  row.querySelector('.airport-ranking-rank').innerText.trim(),
                ]))
                assert.deepEqual(actual, expectedRows.slice(0,57), 'Visible rows must follow the numbered detail sections')
                const allRows = await page.locator('.airport-ranking-table tbody tr').evaluateAll(nodes => nodes.map(row => [row.querySelector('.airport-ranking-name a').getAttribute('href'), row.querySelector('.airport-ranking-rank').textContent.trim()]))
                assert.deepEqual(allRows, expectedRows, 'No entry or anchor is lost in collapsed list')
                await rows.last().locator('.airport-ranking-name a[href="#光速云"]').click({ trial: true })
              }
              assert.ok(await page.locator('.finder-shortcuts a[href="#price-source"]').isVisible())
              const shopRow = id => page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator('.airport-ranking-name a[href="#' + id + '"]') })
              await assertFullList()
              await input.fill('云镜')
              assert.equal(await rows.count(), 1)
              assert.equal(await shopRow('yunjing').locator('.airport-ranking-rank').innerText(), '55')
              assert.equal(compactText(await shopRow('yunjing').locator('.finder-offer').innerText()), '18元100GiB/月')
              assert.equal(await shopRow('yunjing').locator('.finder-links a[target="_blank"]').first().getAttribute('href'), 'https://invite.yunjingvip.com/#/register?code=KEGBPSBc')
              assert.equal(await shopRow('yunjing').getByText('评测').getAttribute('href'), '/blog/yunjing/')
              assert.equal(await page.locator('.airport-detail-item:has(#yunjing)').getByText('详细评测').getAttribute('href'), '/blog/yunjing/')
              assert.equal(await shopRow('yunjing').locator('.find-compare input').count(), 1)
              assert.equal(await page.locator('.airport-detail-item:has(#yunjing) tbody tr').count(), 13)
              assert.match(await page.locator('.airport-detail-item:has(#yunjing) tbody tr').last().innerText(), /每年重置/)
              assert.equal(await shopRow('yunjing').getByRole('checkbox').isEnabled(), true)
              assert.match(await page.locator('#yunjing').innerText(), /55\s*云镜机场/)
              await input.fill('')
              if (!(await disclosure.evaluate(el => el.open))) await disclosure.locator('summary').click()
              assert.equal(compactText(await shopRow('ssone').locator('.finder-offer').innerText()), '15元60GB/月')
              assert.equal(await shopRow('ssone').getByText('FlyBit', { exact: true }).count(), 1)
              assert.equal(await shopRow('ssone').locator('.finder-links a[target="_blank"]').first().getAttribute('href'),
                'https://www.flybit6202.com/#/register?code=MmE2PsQJ')
              assert.equal(await page.locator('.airport-detail-list .airport-plan-empty').count(), 0)
              assert.equal(await page.locator('.airport-detail-list .airport-plan-table').count(), 72)
              assert.match(await shopRow('快狸').innerText(), /15元\/月/)
              assert.match(await shopRow('civetnet').locator('.airport-ranking-plan').innerText(), /97元\/年\s*60\s*GB\/月$/)
              assert.equal(await shopRow('唯兔云').locator('.airport-ranking-plan').innerText(), '现价待核实')
              assert.equal(await page.locator('.airport-detail-item:has(#唯兔云) th:nth-child(2)').innerText(), '历史价')
              const currentRows = rows.filter({ hasNot: page.locator('.airport-ranking-name a[href="#冲上云霄"]') })
              assert.doesNotMatch((await currentRows.locator('.airport-ranking-plan').allTextContents()).join(' '), /历史价|核价|12[/]15/)
              assert.match(await shopRow('冲上云霄').locator('.airport-ranking-plan').innerText(), /历史价 · 2025-02-25/)
              assert.equal(await page.locator('.airport-detail-item:has(#快狸) th:nth-child(2)').innerText(), '历史价')
              assert.equal(await page.locator('.airport-ranking-plan .quote-date, .airport-ranking-plan .quote-label').count(), 0)
              assert.equal(await page.locator('.airport-detail-item:has(#ssone) tbody a').count(), 0)
              await page.locator('.filter-checked').click()
              const activeQuoteIds = Object.keys(quotes).filter(id => id !== 'runway')
               assert.equal(await rows.count(), activeQuoteIds.length)
               assert.equal(await shopRow('runway').count(), 0)
               assert.equal(await shopRow('迅达').count(), 0)
              const checkedIds = await rows.locator('.airport-ranking-name a').evaluateAll(links => links.map(link => link.getAttribute('href').slice(1)))
              assert.deepEqual(checkedIds.sort(), activeQuoteIds.sort())
              assert.doesNotMatch((await rows.locator('.airport-ranking-plan').allTextContents()).join(' '), /历史价|核价/)
              const pricing = await page.locator('.vpn-finder, .airport-detail-list').allTextContents()
              assert.doesNotMatch(pricing.join(' '), /12[/]15|2026-12-15|12 月 15 日/)
              assert.equal(await shopRow('ssone').count(), 1)
              for (const [id, price] of [
                ['xsus', '12元168GB/月'], ['网际快车', '24元100GB不限时'], ['灯塔cloud', '69.99元/季80GB/30天'],
                ['superbiu', '26元50GB/月'], ['阿达西', '3元10GB/30天'], ['miaomiaoyun', '6元128GB/30天'],
              ]) {
                assert.equal(compactText(await shopRow(id).locator('.finder-offer').innerText()), price, id)
              }
              await filters.getByRole('radio', { name: '月付' }).check()
              for (const [id, price] of [
                ['二猫云', '20元130GB/月'], ['一翻云', '20元150GB/月'], ['随便云', '10元68GB/月'],
              ]) {
                assert.equal(compactText(await shopRow(id).locator('.finder-offer').innerText()), price, id)
              }
              await filters.getByRole('radio', { name: '全部' }).check()
              await page.getByLabel('月付预算上限').selectOption('15')
              await page.getByLabel('每月最低流量').selectOption('100')
              assert.equal(await shopRow('灯塔cloud').count(), 0)
              assert.equal(await shopRow('superbiu').count(), 0)
              await universal.check()
              assert.ok(await rows.count() >= 3)
              for (const price of await rows.locator('.finder-offer').allInnerTexts()) {
                const match = compactText(price).match(/^(\d+(?:\.\d+)?)元(\d+(?:\.\d+)?)Gi?B\/(?:月|30天)$/)
                assert.ok(match && Number(match[1]) <= 15 && Number(match[2]) >= 100, price)
              }
              for (const id of ['flybit', 'xxyun', 'xsus']) await shopRow(id).locator('.find-compare input').check()
              await page.locator('.find-go').click()
              const comparisons = page.locator('.compare-grid section')
              assert.equal(await comparisons.count(), 3)
              assert.deepEqual(await comparisons.locator('.compare-source').allTextContents(), ['官网标价', '官网标价', '官网标价'])
              assert.deepEqual(await comparisons.locator('b:first-of-type').allInnerTexts(), ['15 元', '9.99 元', '12 元'])
              assert.deepEqual(await comparisons.locator('b:first-of-type + span').allInnerTexts(), ['128 GiB/月', '100 GB/月', '168 GB/月'])
              await page.keyboard.press('Escape')
              await page.locator('.find-clear').click()
              await filters.getByRole('button', { name: '重置' }).click()
              await assertFullList()
              await input.fill('云界线')
              assert.equal(await rows.count(), 1)
              assert.equal(await rows.locator('.airport-ranking-rank').innerText(), '61')
              await input.press('Escape')
              await assertFullList()
              await input.fill('云界线')
              assert.equal(await rows.count(), 1)
              await input.clear()
              await assertFullList()
              const provider = rows.filter({ has: page.locator('a[href="#flybit"]') })
              const index = await provider.locator('.airport-ranking-rank').innerText()
              await input.fill(' Ｆly Bit ')
              assert.equal(await rows.count(), 1)
              assert.equal(await provider.locator('.airport-ranking-rank').innerText(), index)
              await oneTime.check()
              await universal.check()
              assert.equal(await provider.count(), 1)
              await input.fill('一翻云')
              assert.equal(await rows.count(), 0)
              assert(await page.locator('.ranking-empty').isVisible())
              await universal.uncheck()
              assert.equal(await rows.count(), 1, 'One-time plans belong in the non-expiring filter')
              assert.equal(compactText(await shopRow('一翻云').locator('.finder-offer').innerText()), '100元100GB总量')
              await input.clear()
              for (const [id, price] of [
                ['白羊星', '88元100GB总量'], ['二猫云', '100元100GB总量'], ['yunjing', '59元180GiB每年重置'],
                ['掌中世界', '589元5550GB总量'], ['miaomiaoyun', '88元100GB总量'],
              ]) {
                assert.equal(compactText(await shopRow(id).locator('.finder-offer').innerText()), price, id)
              }
              if (await shopRow('runway').count()) {
                 assert.equal(await shopRow('runway').locator('.finder-offer').count(), 0)
                 assert.equal(await shopRow('runway').locator('.find-compare input').count(), 0)
               }
               assert.equal(await shopRow('快狸').locator('.find-pending').innerText(), '查看套餐')
              assert.equal(await shopRow('快狸').locator('.find-compare input').count(), 0)
              assert.equal(await shopRow('ssone').count(), 0)
              for (const id of ['yunjing', '一翻云', '掌中世界']) await shopRow(id).locator('.find-compare input').check()
              await page.locator('.find-go').click()
              assert.deepEqual(await comparisons.locator('b:nth-of-type(2)').allInnerTexts(), ['59 元', '100 元', '589 元'])
              assert.deepEqual(await comparisons.locator('b:nth-of-type(2) + span').allInnerTexts(),
                ['180 GiB 每年重置', '100 GB 总量', '5550 GB 总量'])
              await page.keyboard.press('Escape')
              await page.locator('.find-clear').click()
              assert.equal(await oneTime.isChecked(), true)
              await input.fill('唯兔云')
              assert.equal(await rows.count(), 0, 'historical traffic packs are not current non-expiring offers')
              await input.fill('u1s1')
              assert.equal(await rows.count(), 1)
              assert.match(await rows.innerText(), /查看套餐/)
              await universal.check()
              assert.equal(await rows.count(), 1)
              await input.press('Escape')
              await assertFullList()
              await universal.check()
              await oneTime.check()
              await input.fill('does-not-exist')
              assert.equal(await rows.count(), 0)
              await filters.getByRole('button', { name: '重置' }).click()
              await assertFullList()
            }
          }
          if (!(await disclosure.evaluate(el => el.open))) await disclosure.locator('summary').click()
          const result = await page.evaluate(() => {
            const errors = []
            const inside = (rect, box) => rect.left >= box.left - 2 && rect.right <= box.right + 2
            const selectors = '.airport-ranking-table td,.airport-ranking-table th,.airport-plan-table td,.airport-plan-table th,.airport-price,.airport-card h3,.airport-detail-meta>*'
            for (const element of document.querySelectorAll(selectors)) {
              const box = element.getBoundingClientRect()
              if (!box.width) continue
              if (element.scrollWidth > element.clientWidth + 2) errors.push({ type: 'element-overflow', text: element.textContent.trim().slice(0, 80) })
              const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
              let node
              while ((node = walker.nextNode())) {
                if (!node.textContent.trim()) continue
                const range = document.createRange()
                range.selectNodeContents(node)
                if ([...range.getClientRects()].some(rect => !inside(rect, box))) errors.push({ type: 'text-outside-cell', text: node.textContent.trim().slice(0, 80) })
              }
            }
            for (const cell of document.querySelectorAll('.airport-ranking-name,.plan-name,td[data-label="周期/类型"],td[data-label="Billing/type"]')) {
              if (getComputedStyle(cell).display === 'grid' && cell.children.length !== 1) errors.push({ type: 'mobile-value-split', text: cell.textContent.trim().slice(0, 80) })
            }
            for (const card of document.querySelectorAll('.airport-card')) {
              const box = card.getBoundingClientRect()
              for (const element of card.querySelectorAll('.airport-price,h3')) {
                if (!inside(element.getBoundingClientRect(), box)) errors.push({ type: 'card-overflow', text: element.textContent.trim().slice(0, 80) })
              }
            }
            return {
              errors,
              documentOverflow: document.documentElement.scrollWidth > innerWidth + 2,
              pageOverflowElements: [...document.querySelectorAll('body *')].filter(element => {
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return rect.width && style.display !== 'none' && style.visibility !== 'hidden' && (rect.right > innerWidth + 2 || rect.left < -2)
              }).slice(-30).map(element => ({ tag: element.tagName, class: element.className, text: element.textContent.trim().slice(0, 80), rect: { left: element.getBoundingClientRect().left, right: element.getBoundingClientRect().right } })),
              numbers: [...document.querySelectorAll('.airport-ranking-rank')].map(element => Number(element.textContent)),
              detailNumbers: [...document.querySelectorAll('.airport-detail-rank')].map(element => Number(element.textContent)),
            }
          })
          results.push({ language, width, kind, ...result })
          if (result.documentOverflow || result.errors.length) {
            await page.screenshot({ path: resolve(output, `${language}-${kind}-${width}-failure.png`) })
          }
          assert.equal(await page.locator('a[href="https://t.me/ermaov1"]').count(), 0, 'Unverified Telegram link must not render')
          if (kind === 'comparison') {
            const superbiu = page.locator('.airport-detail-item').filter({ has: page.locator('#superbiu') })
            const meta = await superbiu.locator('.airport-detail-meta').innerText()
            const history = superbiu.locator('.airport-plan-history')
            const priceHeading = await superbiu.locator('.airport-plan-table thead th').nth(1).innerText()
            const plans = superbiu.locator('.airport-plan-table tbody tr')
            if (language === 'en') {
              assert.match(meta, /Price unverified/)
              assert.match(await history.innerText(), /2026-02-24/)
              assert.match(await history.innerText(), /Current prices and availability are unverified/)
              assert.equal(priceHeading, 'Historical price')
              assert.equal(await plans.count(), 4)
            } else {
              assert.match(compactText(meta), /26元50GB\/月/)
              assert.equal(await history.count(), 0)
              assert.equal(priceHeading, '价格')
              assert.equal(await superbiu.locator('.quote-source').count(), 0)
              const tiers = await plans.evaluateAll(rows => rows.map(row =>
                Array.from(row.cells).slice(1, 5).map(cell => cell.textContent.replace(/\s+/gu, ''))))
              assert.equal(tiers.length, 14)
              assert.ok(tiers.some(([price, data]) => price === '26元/月' && data === '50GB/月'))
              assert.ok(tiers.some(([price, data]) => price === '54元/季' && data === '30GB/月'))
              assert.ok(tiers.some(([price, data, , note]) => price === '178元/年' && data === '240GB/年' && note.includes('全年共用')))
            }
            if (width === 390 || width === 1440) {
              const view = language === 'en' ? 'history' : 'plans'
              await superbiu.screenshot({ path: resolve(output, `${language}-superbiu-${view}-${width}.png`) })
            }
            const expected = Array.from({ length: language === 'zh' ? 73 : 71 }, (_, i) => i + 1)
            assert.deepEqual(result.numbers, expected, `${language}/${width}: missing list number`)
            assert.deepEqual(result.detailNumbers, expected, `${language}/${width}: detail numbers disagree`)
            const punyo = page.locator('.airport-detail-item').filter({ has: page.locator('#punyo') })
            assert.equal(await punyo.locator('.airport-plan-table tbody tr').count(), 10)
            const punyoRow = page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator('a[href="#punyo"]') })
            assert.equal(await punyoRow.count(), 1)
            assert.equal(await punyoRow.locator('.airport-ranking-rank').innerText(), language === 'en' ? '55' : '56')
            assert.equal(await punyo.locator('a[href="https://punyo.top/#/register?invite=ICpqqoi3"]').first().getAttribute('rel'), 'sponsored nofollow noopener')
            if (width === 390 || width === 1440) await punyo.screenshot({ path: resolve(output, `${language}-punyo-plans-${width}.png`) })
            const dalaoyun = page.locator('.airport-detail-item').filter({ has: page.locator('#dalaoyun') })
            assert.equal(await dalaoyun.locator('.airport-plan-table tbody tr').count(), 8)
            assert.match(await dalaoyun.innerText(), language === 'en' ? /No independent tests/ : /无本站独立实测/)
            const dalaoyunRow = page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator('a[href="#dalaoyun"]') })
            const plan = await dalaoyunRow.locator('.airport-ranking-plan').innerText()
            assert.equal(compactText(plan), compactText(language === 'en' ? 'CNY 15 50GB/month' : '15元 50GB/月'))
            await dalaoyunRow.locator('a[href="#dalaoyun"]').click()
            await page.locator('#dalaoyun').waitFor()
            const referral = dalaoyun.locator('a[href="https://ermaozi.dalaoyunaff.com/#/?code=sEyr5n3v"]').first()
            assert.equal(await referral.getAttribute('rel'), 'sponsored nofollow noopener')
            if (width === 390 || width === 1440) await dalaoyun.screenshot({ path: resolve(output, `${language}-dalaoyun-plans-${width}.png`) })
            if (language === 'zh') {
              const row = page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator('a[href="#yunjiexian"]') })
              assert.equal(await row.locator('.airport-ranking-rank').innerText(), '61')
              await row.locator('a[href="#yunjiexian"]').click()
              await page.locator('#yunjiexian').waitFor()
              assert.match(await page.locator('#yunjiexian').innerText(), /61\s*云界线/)
              const planCounts = await page.evaluate(() => Object.fromEntries(
                ['xsus', '网际快车', 'superbiu', 'runway', 'sogo云'].map(id => {
                  const section = document.getElementById(id).closest('article')
                  const rows = [...section.querySelectorAll('.airport-plan-table tbody tr')]
                  return [id, rows.filter(row => row.cells[3].textContent.includes('不限时流量包')).length]
                }),
              ))
              assert.deepEqual(planCounts, { xsus: 4, 网际快车: 5, superbiu: 0, runway: 1, sogo云: 4 })
              assert.match(await page.locator('.airport-detail-item:has(#网际快车) tr').filter({ hasText: '不限时试用包' }).innerText(), /试用价[，；]未参与比价/)
              for (const [id, text] of [['极连云', '96元/年 60GB/月'], ['光速云', '99元/年 59GB/月']]) {
                const annual = page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator(`a[href="#${id}"]`) })
                assert.equal(compactText(await annual.locator('.airport-ranking-plan').innerText()), compactText(text))
              }
              if (width === 1440) await row.screenshot({ path: resolve(output, 'yunjiexian-number.png') })
              if (width === 390) await row.screenshot({ path: resolve(output, 'yunjiexian-mobile.png') })
              if (width === 1440) {
                for (const id of ['xsus', 'shenxing', 'liulianyun', '极连云', '光速云']) {
                  await page.locator('.airport-ranking-table tbody tr').filter({ has: page.locator(`a[href="#${id}"]`) }).screenshot({ path: resolve(output, `${id}-compact-plan.png`) })
                }
              }
            }
          }
          if (width === 390 || width === 1440) {
            await page.locator(kind === 'comparison' ? '.airport-ranking-wrap' : '.airport-card-grid').first().evaluate(element => window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - 80, behavior: 'instant' }))
            await page.evaluate(() => { document.documentElement.classList.remove('dark'); document.documentElement.setAttribute('data-theme', 'light') })
            await page.waitForTimeout(600)
            await page.screenshot({ path: resolve(output, `${language}-${kind}-${width}-light.png`) })
            await page.evaluate(() => { document.documentElement.classList.add('dark'); document.documentElement.setAttribute('data-theme', 'dark') })
            await page.waitForTimeout(600)
            await page.screenshot({ path: resolve(output, `${language}-${kind}-${width}-dark.png`) })
          }
        }
        await page.close()
      }
    }
    // Verify both article routes, local evidence images and discovery from cards.
    for (const language of ['zh', 'en']) {
      for (const width of [320, 390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        const prefix = language === 'en' ? '/en' : ''
        await page.goto(`${base}${prefix}/airport/`, { waitUntil: 'networkidle' })
        const card = page.locator('.airport-card').filter({ has: page.locator(`a[href="${prefix}/blog/dalaoyun/"]`) })
        assert.equal(await card.count(), 1)
        await page.locator('details.airport-deferred > summary').click()
        if (width !== 320) await card.screenshot({ path: resolve(output, `${language}-dalaoyun-card-${width}.png`) })
        await card.locator('.airport-action-secondary').click()
        await page.waitForURL(`${base}${prefix}/blog/dalaoyun/`)
        const article = page.locator('.vp-doc').first()
        const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(text => JSON.parse(text))
        const articleSchema = schemas.find(schema => schema['@type'] === 'BlogPosting')
        assert.ok(articleSchema)
        assert.ok(Date.parse(articleSchema.datePublished) <= Date.now(), 'Publication timestamp must not be in the future')
        assert.ok(Date.parse(articleSchema.dateModified) >= Date.parse(articleSchema.datePublished), 'Modification must not precede publication')
        assert.match(await article.innerText(), /2026-09-23 15:13:41/)
        assert.match(await article.innerText(), /2026-09-23 16:17:30/)
        const tables = article.locator('.client-device-table[role="region"][tabindex="0"]')
        assert.equal(await tables.count(), 2)
        if (width < 720) {
          await tables.first().focus()
          await page.keyboard.press('ArrowRight')
          await page.waitForFunction(element => element.scrollLeft > 0, await tables.first().elementHandle())
          await tables.first().evaluate(element => { element.scrollLeft = 0 })
        }
        const images = article.locator('img[src^="/images/dalaoyun/"]')
        assert.equal(await images.count(), 5)
        for (const img of await images.all()) {
          await img.scrollIntoViewIfNeeded()
          await page.waitForFunction(element => element.complete && element.naturalWidth > 0, await img.elementHandle())
          await img.evaluate(element => element.decode())
          assert.ok(await img.evaluate(element => element.naturalWidth > 0))
        }
        const href = 'https://ermaozi.dalaoyunaff.com/#/?code=sEyr5n3v'
        assert.equal(await article.locator(`a[href="${href}"]`).getAttribute('rel'), 'sponsored nofollow noopener')
        const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        results.push({ language, width, kind: 'dalaoyun-article', errors: [], documentOverflow })
        if (width !== 320) await article.screenshot({ path: resolve(output, `${language}-dalaoyun-article-${width}.png`) })
        await page.close()
      }
    }
    // New listing: validate actual article route, price evidence and referral URL in both languages.
    for (const language of ['zh', 'en']) {
      for (const width of [390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        const prefix = language === 'en' ? '/en' : ''
        await page.goto(`${base}${prefix}/airport/`, { waitUntil: 'networkidle' })
        const card = page.locator('.airport-card').filter({ has: page.locator(`a[href="${prefix}/blog/punyo/"]`) })
        assert.equal(await card.count(), 1)
        await card.locator('img').scrollIntoViewIfNeeded()
        await page.waitForFunction(img => img.complete && img.naturalWidth > 0, await card.locator('img').elementHandle())
        await card.locator('img').evaluate(el => el.decode())
        await card.locator('.airport-action-secondary').click()
        await page.waitForURL(`${base}${prefix}/blog/punyo/`)
        const article = page.locator('.vp-doc').first()
        const image = article.locator('img[src="/images/punyo/offer.webp"]').first()
        await image.scrollIntoViewIfNeeded()
        await page.waitForFunction(img => img.complete && img.naturalWidth > 0, await image.elementHandle())
        await image.evaluate(el => el.decode())
        assert.equal(await article.locator('a[href="https://punyo.top/#/register?invite=ICpqqoi3"]').first().getAttribute('rel'), 'sponsored nofollow noopener')
        assert.ok(await article.locator('a[href="https://t.me/Punyo1/19"]').count())
        const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        results.push({ language, width, kind: 'punyo-article', errors: [], documentOverflow })
        await article.screenshot({ path: resolve(output, `${language}-punyo-article-${width}.png`) })
        await page.close()
      }
    }
    // Existing guides should take readers straight to the comparison table.
    for (const width of [390, 1440]) {
      for (const [slug, label] of [['choose-good-airport', 'selection'], ['0gematwc', 'desktop'], ['eh8f4n86', 'android']]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        await page.goto(`${base}/article/${slug}/`, { waitUntil: 'networkidle' })
        const link = page.locator('a[href="/posts/vpn/#airport-comparison"]').first()
        await link.scrollIntoViewIfNeeded()
        assert.match(await link.innerText(), /套餐.*风险/)
        if (label === 'selection') {
          const text = await page.locator('.vp-doc').innerText()
          assert.match(text, /不代表每家都经过一周实测/)
          assert.match(text, /三天自测只能反映这段时间的体验/)
          assert.doesNotMatch(text, /至少7天实测|至少由我试用一周|规避\s*90%\s*的风险|时间是检验稳定性的唯一标准/)
        } else {
          assert.match(await link.innerText(), /订阅兼容性/)
        }
        const sourceOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        assert.equal(sourceOverflow, false, `${label}/${width}: source page overflows`)
        await page.screenshot({ path: resolve(output, `guide-${label}-${width}.png`) })
        // Plume's desktop outline debounces router.replace(hash) after scrolling.
        // Preserve and validate the real source history entry, not a hashless guess.
        await page.waitForTimeout(1800)
        const sourceHeadings = await page.locator('.vp-doc :is(h2,h3,h4)[id]').evaluateAll(nodes =>
          Object.fromEntries(nodes.map(node => [node.id, node.textContent.trim()])))
        const sourceURL = new URL(page.url())
        assert.equal(sourceURL.pathname, `/article/${slug}/`)
        assert.equal(sourceURL.search, '')
        if (sourceURL.hash) assert.ok(sourceHeadings[decodeURIComponent(sourceURL.hash.slice(1))], 'Source hash must identify a real article heading')
        if (label === 'selection') {
          const expectedHash = width === 390 ? '' : '#_2-线路质量-价格因素'
          assert.equal(decodeURIComponent(sourceURL.hash), expectedHash, 'Exercise both hashless mobile and known desktop heading history')
        }
        await link.click()
        await page.waitForURL(`${base}/posts/vpn/#airport-comparison`)
        const backEntry = await page.evaluate(() => history.state.back)
        assert.equal(decodeURI(backEntry), decodeURI(sourceURL.pathname + sourceURL.hash), 'Comparison history must preserve the exact source entry')
        await page.locator('#airport-comparison').waitFor()
        await page.locator('.airport-ranking-table').first().waitFor()
        await page.waitForFunction(() => {
          const top = document.getElementById('airport-comparison').getBoundingClientRect().top
          return top >= 0 && top < innerHeight / 2
        })
        const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        results.push({ language: 'zh', width, kind: `guide-${label}`, errors: [], documentOverflow })
        await page.goBack({ waitUntil: 'networkidle' })
        await page.waitForURL(url => url.origin === sourceURL.origin && url.pathname === sourceURL.pathname && url.search === '' && decodeURIComponent(url.hash) === decodeURIComponent(sourceURL.hash))
        assert.equal(await page.evaluate(() => history.state.forward), '/posts/vpn/#airport-comparison')
        if (sourceURL.hash) {
          const id = decodeURIComponent(sourceURL.hash.slice(1))
          await page.waitForFunction(({ id, text }) => document.getElementById(id)?.textContent.trim() === text, { id, text: sourceHeadings[id] })
        }
        await page.locator('a[href="/posts/vpn/#airport-comparison"]').waitFor()
        assert.ok(await page.locator('a[href="/posts/vpn/#airport-comparison"]').isVisible())
        assert.equal(await page.locator('a[href="/posts/vpn/#airport-comparison"]').count(), 1)
        await page.close()
      }
    }
    // The two high-risk entries must link to the same evidence article without implying confirmed closure.
    for (const language of ['zh', 'en']) {
      for (const width of [390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.route('**/*', route => route.request().url().startsWith(`${base}/`) ? route.continue() : route.abort())
        const prefix = language === 'en' ? '/en' : ''
        const riskPath = prefix + '/scamvpn/pinhaolian-xunda/'
        await page.goto(`${base}${prefix}/scamvpn/jichang-paolu-huizong/`, { waitUntil: 'networkidle' })
        const evidence = page.locator(`.vp-doc table a[href="${riskPath}"]`)
        assert.equal(await evidence.count(), 2)
        for (const link of await evidence.all()) assert.match(await link.locator('xpath=ancestor::tr').innerText(), language === 'en' ? /High Risk/ : /高危/)
        await page.goto(base + riskPath, { waitUntil: 'networkidle' })
        const article = page.locator('.vp-doc').first()
        assert.match(await article.innerText(), language === 'en' ? /High-risk alert/i : /高度预警/)
        const img = article.locator('img[src*="/img/scamvpn/pinhaolian-xunda/"]')
        assert.equal(await img.count(), 3)
        for (const screenshot of await img.all()) {
          await screenshot.scrollIntoViewIfNeeded()
          await page.waitForFunction(el => el.complete && el.naturalWidth > 0, await screenshot.elementHandle())
        }
        const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
        results.push({ language, width, kind: 'pinhaolian-xunda-risk', errors: [], documentOverflow })
        await article.screenshot({ path: resolve(output, `${language}-pinhaolian-xunda-risk-${width}.png`) })
        await page.close()
      }
    }
    const failed = results.filter(result => result.documentOverflow || result.errors.length)
    assert.deepEqual(failed.map(({ numbers, detailNumbers, ...result }) => result), [], 'Comparison components must not overflow at any tested width')
    console.log(`Airport UI: ${results.length} built-page cases passed (320–1440px, Chinese/English); numbered list/detail anchors and guide navigation verified.`)
  } finally {
    writeFileSync(resolve(output, 'results.json'), JSON.stringify(results, null, 2))
    await browser?.close()
    server.kill()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
