// Node 24. Run from the repository root. --json writes only the report to stdout.
// No provider requests, account data, catalog changes or ranking changes.
import { appendFileSync, globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { getAirportSummaryList } from '../docs/.vuepress/data/airports.ts'
import { validateSiteDates } from '../data/site-date.mjs'
import { extractPlanTables, plansFromTable } from './airports/plan-tables.ts'
import { parseSiteFrontmatter } from './site-frontmatter.mjs'

const labels = {
  aligned: '站内表格相符', review: '需人工复核', historical: '历史或已停推',
  same_source: '同源展示', unknown: '资料不足', no_review: '未填评测链接',
  mixed_currency: '多币种', annual_equivalent: '年付折算或金额口径不明',
}
const cycles = {
  month: '月付', year: '年付', quarter: '季付', half: '半年付',
  days30: '30 天', once: '一次性', unknown: '周期不明',
}
const clean = value => String(value ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase()
const visible = source => source.replace(/<!--[\s\S]*?-->/g, '').replace(/^(?:\x60{3}|~~~).*?^(?:\x60{3}|~~~).*?$/gms, '')
const currencies = s => [
  /(?:[¥￥]|人民币|CNY|\d\s*元)/i.test(s) && 'CNY',
  /(?:(?<![a-z])\$|us\$|美元|USD)/i.test(s) && 'USD',
  /港元|港币|HKD|HK\$/i.test(s) && 'HKD',
  /欧元|EUR|€/i.test(s) && 'EUR',
  /日元|JPY/i.test(s) && 'JPY',
].filter(Boolean)
const quota = s => [...s.matchAll(/(\d+(?:\.\d+)?)(gib|gb?|tib|tb?)(?![a-z])/gi)]
const quantity = match => match ? Number(match[1]) + ({ g: 'GB', t: 'TB' }[match[2]] ?? match[2].toUpperCase()) : null

function period(s) {
  if (/(?:半年|六个月|6个月)/.test(s)) return 'half'
  if (/两年|二年|三年|\d+年/.test(s.replace(/¥?\d+(?:\.\d+)?元?\/年/g, ''))) return 'unknown'
  if (/年付|包年|每年|\/(?:一)?年|^一年$/.test(s)) return 'year'
  if (/季付|季度|\/季|三个月/.test(s)) return 'quarter'
  if (/30天/.test(s)) return 'days30'
  if (/一次性|不限时|\/次/.test(s)) return 'once'
  if (/月付|包月|每月|\/月|月费/.test(s)) return 'month'
  return 'unknown'
}

function parseOffer(price, traffic, hint = '', summary = false) {
  const p = clean(price)
  const t = clean(traffic)
  const units = currencies(p)
  const amounts = [...p.matchAll(/(?:¥|usd|cny|us\$|\$)(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)(?:元|美元)/g)]
  const sizes = quota(t)
  const annual = /年付/.test(p) && !/半年付/.test(p)
  const ambiguousAnnual = summary && annual && !/\/年|每年/.test(p)
  // In “96元/年 60GB/月” the two slashes describe different periods.
  const billingText = summary && sizes.length ? p.slice(0, sizes[0].index) : p
  const explicit = period(billingText)
  const cycle = annual ? 'year' : explicit !== 'unknown' ? explicit
    : summary ? period(p) : period(clean(hint))
  const quotaText = summary && sizes.length ? t.slice(sizes[0].index) : t
  const reset = /(?:每月|\/月|月流量)/.test(quotaText) ? 'month'
    : /(?:每年|\/年)/.test(quotaText) ? 'year' : /30天/.test(quotaText) ? 'days30'
      : cycle === 'once' ? 'once' : 'unknown'
  const fixed = units.length === 1 && ['CNY', 'USD'].includes(units[0]) && amounts.length === 1 && sizes.length === 1
    && !/约|起|至|[-~～]|折|券|优惠|首单|赠|活动|待核|待定|历史|估算|或|未确认|重置.*未说明|定制|多选/.test(p + t)
    && !ambiguousAnnual && !/\d,\d|月均|均摊|[＞＜><+≈]|起售|按量|浮动|参考价|已下架|停售|失效/.test(p + t)
  return {
    price, traffic, cycle, reset, ambiguousAnnual, fixed, currencies: units,
    amount: amounts.length === 1 ? Number(amounts[0][1] ?? amounts[0][2]) : null,
    size: sizes.length === 1 ? quantity(sizes[0]) : null,
  }
}

// Only compare numbers from the same row. Never annualize, convert currencies,
// merge a price from one plan with traffic from another, or equate GB with GiB.
export function compareOffer(summary, rows) {
  const target = parseOffer(summary, summary, '', true)
  const parsed = rows.flatMap(row => {
    const hint = row.oneTime ? '一次性' : row.billingCycle || row.priceHeader
    const terms = String(row.priceText ?? '').split(/[；;]/)
    // A list of explicit period prices can be compared one period at a time.
    const prices = terms.every(part => period(clean(part)) !== 'unknown' || /\/(?:两|三)年/.test(clean(part))) ? terms : [row.priceText]
    return prices.map(price => ({
      ...parseOffer(price, row.traffic, hint), name: row.name, conditional: row.conditional,
    }))
  })
  const currencies = [...new Set([...target.currencies, ...parsed.flatMap(r => r.currencies),
    ...rows.map(r => r.currency).filter(Boolean)])]
  const out = { billing: target.cycle, quotaPeriod: target.reset, currencies }
  if (currencies.length > 1) return { ...out, status: 'mixed_currency' }
  if (target.ambiguousAnnual) return { ...out, status: 'annual_equivalent' }
  if (!target.fixed || target.cycle === 'unknown') return { ...out, status: 'unknown' }

  const comparable = parsed.filter(r => r.fixed && !r.conditional && r.cycle === target.cycle)
  const same = comparable.find(r => r.amount === target.amount && r.size === target.size
    && r.reset !== 'unknown' && r.reset === target.reset)
  const sample = r => ({ name: r.name, price: r.price, traffic: r.traffic })
  if (same) return { ...out, status: 'aligned', reference: sample(same) }
  const annual = parsed.find(r => r.fixed && !r.conditional && r.cycle === 'year' && r.size === target.size
    && Math.abs(r.amount - target.amount * 12) < 0.001)
  if (target.cycle === 'month' && annual) {
    return { ...out, status: 'annual_equivalent', issue: '仅年费折算相符，未见这一月付价', reference: sample(annual) }
  }
  const near = comparable.find(r => r.amount === target.amount)
    ?? comparable.find(r => r.size === target.size)
    ?? comparable[0]
  if (near) {
    const issue = near.amount === target.amount && near.size === target.size
      ? near.reset === 'unknown' || target.reset === 'unknown' ? '流量重置周期未写明' : '流量周期不同'
      : near.amount === target.amount ? '同价流量不同'
        : near.size === target.size ? '同流量标价不同' : '同周期未找到这组标价和流量'
    return { ...out, status: 'review', issue, reference: sample(near) }
  }
  if (parsed.some(r => r.conditional)) return { ...out, status: 'unknown', issue: '含券后价或活动条件' }
  const other = parsed.find(r => r.fixed && r.size === target.size && r.cycle !== 'unknown')
  return other
    ? { ...out, status: 'review', issue: '相同流量仅找到其他付费周期', reference: sample(other) }
    : { ...out, status: 'unknown' }
}

function readTables(markdown) {
  const rows = extractPlanTables(markdown).flatMap(table => plansFromTable(table).map(row => ({
    ...row, priceHeader: table.headers.find(h => /价格|月费/.test(h)),
    conditional: table.headers.some(h => /券后价|折后价/.test(h)) || /限时活动|首单/.test(table.heading),
  })))
  // Some older reviews put each payment term in its own column (e.g. VIP1).
  const columns = []
  for (const match of markdown.matchAll(/^\|\s*等级\s*\|\s*流量\s*\|\s*月付\s*\|.*\n\|[- :|]+\n((?:\|[^\n]+(?:\n|$))+)/gm)) {
    for (const line of match[1].trim().split('\n')) {
      const [, name, traffic, priceText] = line.split('|').map(s => s.trim())
      if (priceText && traffic) columns.push({ name, traffic, priceText, billingCycle: '月付' })
    }
  }
  return { rows, columns }
}

const describe = row => [row.name, row.priceText, row.traffic, row.billingCycle, row.oneTime ? '一次性' : '']
  .filter(Boolean).join(' · ')

// Compare every published tier, including non-entry plans. Matching copies only
// establish synchronization with the Markdown source, never independent prices.
function differences(catalog, rows) {
  const keys = items => new Map(items.map(r => [clean(describe(r)), describe(r)]))
  const a = keys(catalog)
  const b = keys(rows)
  const extra = (from, to) => [...from].filter(([k]) => !to.has(k)).map(([, value]) => value)
  return { onlyCatalog: extra(a, b), onlyArticle: extra(b, a) }
}

const isLocal = href => /^\/(?:article|blog)\/[^/?#\\\s]+\/$/u.test(href) && !/%|\/\.{1,2}\//.test(href)
const historical = /历史(?:套餐|价格|标价)|已停止推广|仅作存档/
const issueDates = (data, now) => [
  ...(!data.createTime ? ['缺少文章日期'] : []),
  ...validateSiteDates(data, now).map(v => '日期异常 ' + v.type),
]

export function auditEntry(item, documents, now = new Date()) {
  const { id, name, minPlanText, reviewHref = '', plans = [], historicalPlansAsOf = null } = item
  const issues = []
  const result = {
    id, name, minPlanText, reviewHref: isLocal(reviewHref) ? reviewHref : null,
    sourceFile: null, articleDate: null, historicalPlansAsOf, catalogRows: plans.length, articleRows: 0,
    evidence: 'none', issues,
  }
  if (!minPlanText?.trim()) issues.push('缺少汇总标价')
  if (historicalPlansAsOf !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(historicalPlansAsOf)
      || validateSiteDates({ createTime: historicalPlansAsOf + ' 00:00:00' }, now).length)) issues.push('历史记录日期异常')
  let articleRows = []
  let archived = Boolean(historicalPlansAsOf) || historical.test(minPlanText)
  if (reviewHref && !result.reviewHref) issues.push('评测链接不是原始站内路径')
  const docs = documents.get(result.reviewHref) ?? []
  if (result.reviewHref && docs.length !== 1) issues.push(docs.length ? '评测路径重复' : '找不到该路径对应的评测原文')
  if (docs.length === 1) {
    const { data, content, file } = docs[0]
    const body = visible(content)
    result.sourceFile = file
    result.articleDate = data.updateTime ?? data.createTime ?? null
    issues.push(...issueDates(data, now))
    archived ||= historical.test([data.title, data.description, body].join('\n'))
    const components = [...body.matchAll(/<AirportPlanTable\b[^>]*>/g)]
    if (components.some(m => m[0].match(/airport-id=["']([^"']+)["']/)?.[1] !== id)) issues.push('套餐组件指向其他条目')
    if (components.length && !plans.length) issues.push('套餐组件没有结构化套餐')
    const { rows, columns } = readTables(body)
    articleRows = [...rows, ...columns]
    result.articleRows = articleRows.length
    result.evidence = articleRows.length ? 'markdown' : components.length ? 'component' : 'no_fixed_table'
    if (rows.length) {
      const diff = differences(plans, rows)
      if (diff.onlyCatalog.length || diff.onlyArticle.length) {
        result.differences = diff
        issues.push('结构化套餐与评测原表有出入')
      }
    }
  }

  // Scope the green result to a literal table row in the linked review.
  const comparison = compareOffer(minPlanText, articleRows.length ? articleRows : plans)
  const { issue, status, ...info } = comparison
  Object.assign(result, info)
  if (!archived && issue) issues.push(issue)
  if (archived && !/待核实|历史|停止|下架/.test(minPlanText)) issues.push('评测为历史记录，汇总仍显示数字')
  if (!archived && plans.length && articleRows.length) {
    const catalog = compareOffer(minPlanText, plans)
    if (catalog.status === 'mixed_currency') {
      result.currencies = catalog.currencies
      if (status !== 'mixed_currency') issues.push('结构化套餐涉及其他币种')
    } else if (catalog.status === 'review' && status === 'aligned') issues.push('汇总与结构化套餐不符')
  }
  if (archived) result.status = 'historical'
  else if (issues.length && !(status === 'annual_equivalent' && issue && issues.length === 1)) result.status = 'review'
  else if (!reviewHref) result.status = 'no_review'
  else if (!articleRows.length && status === 'aligned') result.status = 'same_source'
  else result.status = status
  return result
}

// Examples with an editor's quote use that dated row, never a stale review.
// Keep exact units and the purchase term. Trial and annual equivalents do not qualify.
function checkQuotedExample(example, quote) {
  example.evidence = 'manual_quote'
  example.quoteDate = quote.date
  example.stale = quote.stale
  const periods = example.cycle === 'month' ? ['monthly'] : ['once', 'single', 'onceAnnualReset']
  const amount = /^(\d+(?:\.\d+)?)\s*元$/.exec(example.price)
  const quota = /^(\d+(?:\.\d+)?)\s*(GB|GiB|TB|TiB)$/.exec(example.traffic)
  if (quote.issues.length || quote.disabled) {
    example.issues.push('人工核价记录异常或已停用')
  } else if (!amount || !quota) {
    example.issues.push('请写明示例的固定价格和流量单位')
  } else {
    const row = quote.offers.find(o => periods.includes(o.period) && o.price === Number(amount[1])
      && o.quota === Number(quota[1]) && o.unit === quota[2])
    if (!row) example.issues.push('官网核价记录中未找到同周期、同价和同流量单位的档位')
    else {
      example.status = 'quote_match'
      example.reference = row
    }
  }
}

function checkExamples(markdown, entries, items, documents, manualQuotes) {
  const examples = []
  let cycle
  for (const line of visible(markdown).split(/\r?\n/)) {
    if (!line.startsWith('|')) { cycle = null; continue }
    const [, link, price, traffic] = line.split('|').map(s => s.trim())
    if (link === '机场') {
      cycle = /一次|不限时/.test(price) ? 'once' : /月/.test(price) ? 'month' : null
      continue
    }
    if (!cycle || /^:?-+/.test(link)) continue
    const [, name, url = ''] = link.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? []
    const [path, anchor] = url.split('#')
    const entry = entries.find(e => e.reviewHref === path)
    const issues = []
    const example = { name: name ?? '无法读取', reviewHref: isLocal(path) ? url : null, price, traffic, cycle, issues }
    if (!entry) issues.push('示例链接与汇总评测路径不符')
    else {
      const item = items.find(i => i.id === entry.id)
      const article = documents.get(path)?.[0]
      if (!article) issues.push('缺少示例原文')
      if (anchor && !article?.content.includes('{#' + anchor + '}') && !article?.content.includes('id="' + anchor + '"')) issues.push('核对原文锚点')
      if (![item.name, item.id].some(n => clean(n) === clean(name))) issues.push('示例名称和链接不对应')
      const quote = manualQuotes?.entries.find(q => q.id === entry.id)
      if (quote) checkQuotedExample(example, quote)
      else {
        const text = price + ' ' + traffic + (cycle === 'month' ? '/月' : '(不限时)')
        const catalog = compareOffer(text, item.plans)
        const { rows, columns } = readTables(visible(article?.content ?? ''))
        const original = compareOffer(text, [...rows, ...columns])
        example.evidence = entry.evidence
        example.status = entry.status === 'historical' ? 'historical'
          : entry.evidence === 'component' && catalog.status === 'aligned' ? 'same_source' : original.status
        if (original.status === 'review') issues.push('示例与评测表格需核对')
        if (catalog.status === 'review') issues.push('示例与结构化套餐需核对')
      }
    }
    if (issues.length) example.status = 'review'
    examples.push(example)
  }
  return examples
}


// Preserve the original terms even when multiple payment types share a filter.
const quotePeriods = {
  monthly: '月付', once: '一次性', quarter: '季付', year: '年付', trial: '试用', unclear: '周期未明确',
  halfYear: '半年付', twoYear: '两年付', threeYear: '三年付', daily30: '30天按日重置', daily90: '90天按日重置', daily365: '365天按日重置',
  yearPack: '全年共享', twoYearPack: '两年付按年重置', threeYearPack: '三年付按年重置', days90: '90天共享', days365: '365天共享',
  onceAnnualReset: '一次付费（每年重置）', single: '一次性（未写明有效期）', starting: '起价（未标明付款周期）',
}
const units = new Set(['GB', 'GiB', 'TB', 'TiB'])
const DAY_MS = 86_400_000
const quoteAgeLimit = 30
const hasText = s => typeof s === 'string' && s.trim().length > 0
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

// These are dated transcriptions from provider pages, not today's observations.
// Count Shanghai calendar days, not elapsed local hours on the Actions runner.
export function auditManualQuotes(items, records, now = new Date()) {
  const byId = new Map(items.map(item => [item.id, item.name]))
  const today = new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10)
  const entries = []
  const issues = []
  if (!object(records) || !Object.keys(records).length) issues.push('人工核价文件缺失、为空或 JSON 格式有误')
  for (const [id, value] of Object.entries(object(records) ? records : {})) {
    const row = object(value) ? value : {}
    const problems = []
    if (!byId.has(id)) problems.push('编号不在汇总内')
    const date = typeof row.date === 'string' ? row.date : null
    let ageDays = null
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || validateSiteDates({ createTime: date + ' 00:00:00' }, now).length) {
      problems.push('核价日期无效或晚于今天')
    } else {
      ageDays = (Date.parse(today) - Date.parse(date)) / DAY_MS
    }
    if (!hasText(row.note)) problems.push('缺少核价说明')
    if (row.disabled !== undefined && typeof row.disabled !== 'boolean') problems.push('停用标记应为布尔值')
    const disabled = row.disabled === true
    const offers = []
    const seen = new Set()
    if (!Array.isArray(row.offers) || (disabled ? row.offers.length !== 0 : row.offers.length === 0)) {
      problems.push(disabled ? '停用记录的档位必须为空数组' : '缺少核价档位')
    } else {
      for (const [i, offer] of row.offers.entries()) {
        const [period, price, quota, unit, name] = Array.isArray(offer) ? offer : []
        const slot = '第 ' + (i + 1) + ' 档'
        if (!Array.isArray(offer) || offer.length !== 5 || typeof period !== 'string' || !Object.hasOwn(quotePeriods, period)
          || !Number.isFinite(price) || price < 0 || (price === 0 && period !== 'trial')
          || !Number.isFinite(quota) || quota <= 0 || !units.has(unit) || !hasText(name)) {
          problems.push(slot + '的周期、价格、流量、单位或名称无效')
          continue
        }
        const key = JSON.stringify(offer)
        if (seen.has(key)) problems.push(slot + '与已有档位重复')
        seen.add(key)
        offers.push({ period, price, quota, unit, name })
      }
    }
    for (const problem of problems) issues.push(id + ' ' + problem)
    // Quarantine the entire record if any tier fails validation.
    entries.push({
      id, name: byId.get(id) ?? id, date, ageDays, disabled, stale: ageDays !== null && ageDays >= quoteAgeLimit,
      note: hasText(row.note) ? row.note : null, offers: problems.length ? [] : offers, issues: problems,
    })
  }
  return {
    asOf: today, maxAgeDays: quoteAgeLimit, issues, entries,
    listed: entries.filter(e => e.offers.length).length,
    offerCount: entries.reduce((n, e) => n + e.offers.length, 0),
    disabled: entries.filter(e => e.disabled && !e.issues.length).length,
    due: entries.filter(e => e.stale).map(e => e.id),
  }
}

export function auditOffers(items, docs, page, now = new Date(), quotes) {
  const documents = new Map()
  for (const doc of docs) {
    const path = doc.data.permalink
    if (!isLocal(path)) continue
    if (!documents.has(path)) documents.set(path, [])
    documents.get(path).push(doc)
  }
  const entries = items.map(item => auditEntry(item, documents, now))
  const issues = issueDates(page.data, now)
  if (page.data.permalink !== '/posts/vpn/') issues.push('汇总路径已改变')
  if (!items.length || new Set(items.map(i => i.id)).size !== items.length) issues.push('汇总为空或条目重复')
  const linked = entries.map(e => e.reviewHref).filter(Boolean)
  if (new Set(linked).size !== linked.length) issues.push('不同条目共用评测路径')
  const manualQuotes = quotes === undefined ? undefined : auditManualQuotes(items, quotes, now)
  const examples = checkExamples(page.content, entries, items, documents, manualQuotes)
  const countExamples = cycle => {
    const rows = examples.filter(e => e.cycle === cycle)
    return { total: rows.length, quoteMatches: rows.filter(e => e.status === 'quote_match').length }
  }
  const counts = Object.fromEntries(Object.keys(labels).map(key => [key, entries.filter(e => e.status === key).length]))
  return {
    generatedAt: now.toISOString(), source: '/posts/vpn/', scope: '仅核对站内静态资料，不能证明在售、现价或可用性。',
    summary: {
      total: entries.length, counts, issues,
      needsReview: entries.filter(e => e.issues.length).length,
      catalogRows: entries.reduce((n, e) => n + e.catalogRows, 0),
      examples: examples.length, exampleIssues: examples.filter(e => e.issues.length).length,
      exampleCounts: { monthly: countExamples('month'), once: countExamples('once') },
    },
    entries, examples, manualQuotes,
  }
}

const escape = value => String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replace(/[|\n\r]/g, ' ').replace(/([\\[\]`])/g, '\\$1')

function quoteSummary(q) {
  const lines = [
    '### 官网人工核价记录', '',
    '人工记录 ' + q.listed + ' 家、' + q.offerCount + ' 档，另有 ' + q.disabled + ' 家停用。按北京时间 ' + q.asOf
      + ' 计算，满 ' + q.maxAgeDays + ' 天需复核。每日运行不刷新核价日期。',
    '',
    ...q.issues.map(problem => '- 数据异常 · ' + escape(problem)),
  ]
  if (q.due.length) lines.push('- 到期提醒 · ' + q.entries.filter(e => e.stale).map(e => escape(e.name)).join('、'))
  lines.push('', '| 名称 | 人工核价日期 | 记录状态 | 官网档位与说明 |', '| --- | --- | --- | --- |')
  for (const e of q.entries) {
    const status = e.issues.length ? '数据异常' : e.disabled ? '已停用' : '已记录'
    const offers = e.offers.map(o => [o.name, quotePeriods[o.period], o.price + ' 元', o.quota + ' ' + o.unit].join(' '))
    lines.push('| ' + [e.name, e.date, status + (e.stale ? ' · 已满 ' + e.ageDays + ' 天，需复核' : ''),
      [...offers, e.note].filter(Boolean).join(' / ')].map(escape).join(' | ') + ' |')
  }
  return [...lines, '', '### 站内原文和汇总', '']
}

export function formatSummary({ generatedAt, summary: s, entries, examples, scope, manualQuotes }) {
  const lines = [
    '## 机场套餐站内核对',
    '',
    generatedAt + ' · ' + s.total + ' 家 · ' + s.catalogRows + ' 个结构化套餐 · ' + s.needsReview + ' 家有待查项',
    '', scope,
    '“站内表格相符”仅指评测原文中有同一行的固定价格、付费周期、流量和重置方式。组件回显、历史价及折算价不计入。文章日期也不代表商家更新日期。',
    '',
    Object.entries(s.counts).map(([k, n]) => labels[k] + ' ' + n).join(' · '),
    '',
    ...s.issues.map(issue => '- ' + escape(issue)),
    '',
    ...(manualQuotes ? quoteSummary(manualQuotes) : []),
    '| 名称 | 汇总 | 结果 | 付费 | 原文记录或待查项 | 评测日期 |',
    '| --- | --- | --- | --- | --- | --- |',
  ]
  for (const e of entries) {
    const ref = e.reference
    const detail = [...e.issues, ...(ref ? [[ref.name, ref.price, ref.traffic].join(' ')] : [])]
    if (e.historicalPlansAsOf) detail.push('存档 ' + e.historicalPlansAsOf)
    if (e.currencies.length > 1) detail.push(e.currencies.join('/'))
    if (!detail.length && e.evidence === 'no_fixed_table') detail.push('未识别到固定套餐表')
    lines.push('| ' + [e.name, e.minPlanText, labels[e.status], cycles[e.billing],
      detail.join(' / ') || '—', e.articleDate?.slice(0, 10)].map(escape).join(' | ') + ' |')
  }
  lines.push('', '### 汇总页手写示例', '')
  const { monthly, once } = s.exampleCounts
  lines.push('与官网人工记录相符的示例 · 月付 ' + monthly.quoteMatches + '/' + monthly.total
    + ' · 不限时 ' + once.quoteMatches + '/' + once.total, '')
  for (const e of examples) {
    const status = e.status === 'quote_match' ? '人工记录相符' : labels[e.status]
    const notes = e.evidence === 'manual_quote' ? [e.quoteDate, e.reference?.name, e.stale ? '到期需复核' : null] : []
    lines.push('- ' + [e.name, e.cycle === 'once' ? '不限时' : '月付', e.price, e.traffic,
      status, ...notes, ...e.issues].filter(Boolean).map(escape).join(' · '))
  }
  if (!examples.length) lines.push('未识别到按月或一次付清的示例表，请检查表头。')
  return lines.join('\n') + '\n'
}

// Existing editorial discrepancies and 30-day reminders are advisory.
export function hasAuditErrors(report) {
  return report.summary.issues.length > 0 || (report.manualQuotes?.issues.length ?? 0) > 0
}

export function auditRepository() {
  const read = file => ({ file, ...parseSiteFrontmatter(readFileSync(file, 'utf8')) })
  const page = read('docs/blog/机场推荐/vpn.md')
  const items = getAirportSummaryList(true)
  const docs = globSync('docs/blog/**/*.md').map(read)
  let quotes
  try {
    quotes = JSON.parse(readFileSync('docs/.vuepress/data/airport-quotes.json', 'utf8'))
  } catch {
    // Preserve the independent article report even if the quote file is broken.
    quotes = null
  }
  return auditOffers(items, docs, page, new Date(), quotes)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = auditRepository()
  const summary = formatSummary(report)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
  process.stdout.write(process.argv.includes('--json') ? JSON.stringify(report, null, 2) + '\n' : summary)
  if (hasAuditErrors(report)) process.exitCode = 1
}
