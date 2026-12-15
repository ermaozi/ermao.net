import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const source = 'https://888.fastfastfast.buzz/'
const quotes = JSON.parse(await readFile(new URL('../docs/.vuepress/data/airport-quotes.json', import.meta.url), 'utf8')).flybit
const scope = '只比对官方入口「订阅套餐」的公开标价、计费周期和流量。未登录、下单或核实结算价。'

export function permitted(url, method, type) {
  const target = new URL(url)
  if (method !== 'GET' || target.origin + '/' !== source || target.username || target.password) return false
  if (type === 'document') return url === source
  return ['script', 'stylesheet', 'xhr', 'fetch', 'font', 'image'].includes(type)
    && !/login|signin|register|sign-up|logout|auth|token|password|checkout|purchase|payment|download|invite/i.test(target.pathname + target.search)
}

export function comparePrices(headings, regionText) {
  const report = { source, checkedAt: new Date().toISOString(), reference: quotes.date, scope, status: 'manual_review' }
  const offers = quotes.offers
  const titles = headings.filter(title => title.trim() !== '订阅套餐')
  const names = titles.map(title => title.replace(/^\s*👑\uFE0F?\s*/u, '').trim())
  if (offers.length !== 8 || titles.length !== 8 || new Set(names).size !== 8
      || !offers.every(row => names.includes(row[4]))) {
    return { ...report, note: '未能识别完整的八档公开套餐，请人工复核。' }
  }
  let offset = 0
  const starts = titles.map(title => {
    const index = regionText.indexOf(title, offset)
    offset = index + title.length
    return index
  })
  if (starts.includes(-1)) return { ...report, note: '套餐标题与正文不一致，请人工复核。' }
  const review = []
  for (const [period, price, quota, unit, name] of offers) {
    const i = names.indexOf(name)
    const detail = regionText.slice(starts[i] + titles[i].length, starts[i + 1])
    const match = /^\s*[¥￥]\s*(\d+(?:\.\d{1,2})?)\s*\/\s*(月付|按流量（不限时）)\s*(\d+(?:\.\d{1,2})?)\s*(GiB|TiB)\s*流量/u.exec(detail)
    if (!match || Number(match[1]) !== price || (match[2] === '月付' ? 'monthly' : 'once') !== period
        || Number(match[3]) !== quota || match[4] !== unit || /已下架|停售|已售罄/.test(detail)) review.push(name)
  }
  if (review.length) return { ...report, review, note: '以下套餐与记录不同或无法识别，请人工复核。' + review.join('、') }
  return { ...report, status: 'matched', note: '八档公开标价、计费周期和流量与站内记录一致。' }
}

export async function readRegion(page) {
  const region = page.getByRole('region', { name: '订阅套餐', exact: true })
  const headings = region.locator('h3:visible')
  await headings.nth(7).waitFor({ timeout: 15_000 })
  return comparePrices(await headings.allInnerTexts(), await region.innerText())
}

async function readPublicPrices() {
  let browser
  try {
    const { chromium } = await import('playwright')
    const executablePath = process.env.CHROMIUM_PATH || undefined
    browser = await chromium.launch({ headless: true, executablePath, timeout: 15_000 })
    const context = await browser.newContext({ acceptDownloads: false, serviceWorkers: 'block', locale: 'zh-CN' })
    const page = await context.newPage()
    page.setDefaultTimeout(10_000)
    context.on('page', other => { if (other !== page) void other.close().catch(() => {}) })
    page.on('download', download => void download.cancel().catch(() => {}))
    await context.routeWebSocket('**/*', socket => socket.close())
    await context.route('**/*', async route => {
      try {
        const req = route.request()
        if (!permitted(req.url(), req.method(), req.resourceType()) || req.frame() !== page.mainFrame()) return await route.abort()
        // Never let Chrome follow a redirect, including redirects from subresources.
        const headers = { accept: req.headers().accept || '*/*' }
        const response = await route.fetch({ headers, maxRedirects: 0, maxRetries: 0, timeout: 10_000 })
        const out = response.headers()
        if (!response.ok() || /attachment/i.test(out['content-disposition'] ?? '')) return await route.abort()
        delete out['set-cookie']
        if (req.resourceType() === 'document') {
          const policy = "sandbox allow-scripts allow-same-origin; default-src 'self' 'unsafe-inline' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'self'"
          out['content-security-policy'] = [out['content-security-policy'], policy].filter(Boolean).join(', ')
        }
        await route.fulfill({ response, headers: out })
      } catch {
        await route.abort().catch(() => {})
      }
    })
    await page.goto(source, { waitUntil: 'domcontentloaded', timeout: 20_000 })
    return await readRegion(page)
  } catch {
    return { ...comparePrices([], ''), note: '未能读取官方入口的公开套餐，请人工复核。' }
  } finally {
    await browser?.close().catch(() => {})
  }
}

if (import.meta.main) {
  const report = await readPublicPrices()
  await mkdir('artifacts', { recursive: true })
  await writeFile('artifacts/airport-public-prices.json', JSON.stringify(report, null, 2) + '\n')
  const summary = ['## FlyBit 公开标价核对', report.checkedAt + ' · 站内记录 ' + report.reference, report.note, scope, ''].join('\n\n')
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary)
  console.log(summary)
}
