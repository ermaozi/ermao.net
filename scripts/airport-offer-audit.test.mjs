import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { auditOffers, auditRepository, compareOffer, formatSummary, auditManualQuotes, hasAuditErrors } from './airport-offer-audit.mjs'
import { getAirportSummaryList } from '../docs/.vuepress/data/airports.ts'

const now = new Date('2026-12-15T00:00:00Z')
const plan = (priceText = '¥15/月', traffic = '128GB/月', name = '普通版') => ({ name, priceText, traffic })
const table = '| 套餐 | 价格 | 流量 |\n| --- | --- | --- |\n| 普通版 | ¥15/月 | 128GB/月 |\n'
const item = { id: 'test', name: '样例', minPlanText: '15元 128G/月', reviewHref: '/blog/demo/', plans: [plan()] }
const meta = { createTime: '2026/12/14 11:00:00', permalink: item.reviewHref }
const doc = { file: 'docs/blog/demo.md', content: table, data: meta }
const page = { data: { ...meta, permalink: '/posts/vpn/' }, content: '' }
const check = (overrides = {}, article = {}, summary = page) =>
  auditOffers([{ ...item, ...overrides }], [{ ...doc, ...article }], summary, now).entries[0]

test('fixed table evidence compares a single row and every catalog tier', () => {
  assert.equal(check().status, 'aligned')
  assert.equal(check({ minPlanText: '16元 128GB/月' }).issues[0], '同流量标价不同')
  assert.equal(check({ minPlanText: '15元 100GB/月' }).issues[0], '同价流量不同')
  const split = compareOffer(item.minPlanText, [plan('¥15/月', '200GB/月'), plan('¥20/月', '128GB/月')])
  assert.equal(split.status, 'review')
  const drift = check({ plans: [plan(), plan('¥99/月', '1TB/月', '进阶版')] })
  assert.equal(drift.status, 'review')
  assert.match(drift.differences.onlyCatalog[0], /进阶版/)
  const missing = check({}, { content: table + '| 进阶版 | ¥30/月 | 300GB/月 |\n' })
  assert.equal(missing.differences.onlyArticle.length, 1)
})

test('component echoes, prose, code samples and hidden tables cannot verify a price', () => {
  const echo = '<AirportPlanTable airport-id="test" />'
  const same = check({}, { content: echo })
  assert.equal(same.status, 'same_source')
  assert.equal(same.evidence, 'component')
  assert.equal(check({ plans: [] }, { content: echo }).status, 'review')
  assert.equal(check({}, { content: echo.replace('test', 'other') }).status, 'review')
  for (const content of ['订阅 15 元 128G/月', '<!--' + table + '-->', '~~~\n' + table + '~~~']) {
    assert.notEqual(check({}, { content }).status, 'aligned')
  }
})

test('annual payment, monthly renewal, quota resets, once and 30-day cycles stay separate', () => {
  const annual = plan('¥120/年', '30GB/月')
  assert.equal(compareOffer('120元/年 30GB/月', [annual]).status, 'aligned')
  assert.equal(compareOffer('10元 30GB/月', [annual]).status, 'annual_equivalent')
  assert.equal(compareOffer('10元 30G/月（年付）', [annual]).status, 'annual_equivalent')
  assert.equal(compareOffer('120元/年 30GB/年', [annual]).status, 'review')
  assert.notEqual(compareOffer('120元/月 30GB/年', [plan('¥120/年', '30GB/年')]).status, 'aligned')
  assert.equal(compareOffer('120元/年 30GB/30天', [plan('120元/年', '30G/30天')]).status, 'aligned')
  const pack = { ...plan('¥15', '128GB'), oneTime: true }
  assert.equal(compareOffer('15元 128GB(不限时)', [pack]).status, 'aligned')
  assert.equal(compareOffer(item.minPlanText, [pack]).status, 'review')
  assert.equal(compareOffer(item.minPlanText, [plan('¥15/月；¥41/季；¥155/年')]).status, 'aligned')
})

test('no automatic exchange rates, approximate offers, missing terms or GB to GiB conversions', () => {
  assert.equal(compareOffer('15元 128G/月', [plan('$15/月')]).status, 'mixed_currency')
  assert.equal(compareOffer('15元 128G/月', [plan(), plan('USD 2/月')]).status, 'mixed_currency')
  assert.equal(compareOffer('15元 128GiB/月', [plan()]).status, 'review')
  assert.equal(compareOffer('15元 128G/月', [plan('HK$15/月')]).status, 'mixed_currency')
  assert.notEqual(check({ plans: [{ ...plan(), currency: 'USD' }] }).status, 'aligned')
  for (const label of ['现价待核实', '15元/月起', '约15元 128G/月', '15元 128G/月起', '首单15元 128G/月']) {
    assert.equal(compareOffer(label, [plan()]).status, 'unknown')
  }
  assert.notEqual(compareOffer(item.minPlanText, [plan('¥15/月', '128G')]).status, 'aligned')
  assert.notEqual(compareOffer(item.minPlanText, [plan('¥15/月', '128GB（重置未说明）')]).status, 'aligned')
  assert.notEqual(compareOffer(item.minPlanText, [{ ...plan(), conditional: true }]).status, 'aligned')
})

test('historical tables and invalid or future dates are explicit and never verified as current', () => {
  assert.equal(check({ historicalPlansAsOf: '2026-02-24' }).status, 'historical')
  assert.equal(check({}, { content: '这里保留历史套餐记录。\n\n' + table }).status, 'historical')
  assert.match(check({ historicalPlansAsOf: '2026-02-30' }).issues[0], /日期异常/)
  for (const updateTime of ['2026/02/30 00:00:00', '2026/12/15 08:00:01', '2025/10/02 00:00:00']) {
    assert.equal(check({}, { data: { ...meta, updateTime } }).status, 'review')
  }
})

test('require the exact local permalink and surface missing or ambiguous article paths', () => {
  assert.equal(check({ reviewHref: '' }).status, 'no_review')
  for (const reviewHref of ['https://third.party/page/', '//third.party/', '/blog/../', '/blog/demo/?token=x', '/blog/other/']) {
    const row = check({ reviewHref })
    assert.equal(row.status, 'review')
    assert.doesNotMatch(JSON.stringify(row), /third\.party|token=x/)
  }
  assert.match(auditOffers([item], [doc, doc], page, now).entries[0].issues[0], /重复/)
})

test('summary examples retain the original paths and flag wrong anchors or mismatched prices', () => {
  const content = '| 机场 | 首次付 1 个月 | 每月流量 |\n| --- | --- | --- |\n| [样例](/blog/demo/#bad) | 18 元 | 128 GB |'
  const report = auditOffers([item], [doc], { ...page, content }, now)
  assert.equal(report.examples[0].reviewHref, '/blog/demo/#bad')
  assert.equal(report.summary.exampleIssues, 1)
  assert.match(report.examples[0].issues.join(' '), /锚点.*评测表格/)
  assert.match(formatSummary(report), /汇总页手写示例/)
})


const quote = {
  date: '2026-12-15', note: '页面标作 GiB。',
  offers: [['monthly', 15, 128, 'GiB', '月付入门'], ['once', 36, 128, 'GiB', '流量包']],
}

const examplesPage = {
  ...page,
  content: [
    '| 机场 | 首次付 1 个月 | 每月流量 |', '| --- | --- | --- |',
    '| [样例](/blog/demo/) | 15 元 | 128 GiB |', '',
    '| 机场 | 一次付清 | 总流量 |', '| --- | --- | --- |',
    '| [样例](/blog/demo/) | 36 元 | 128 GiB |',
  ].join('\n'),
}

test('new examples match exact manual tiers and retain old article discrepancies independently', () => {
  const review = { ...doc, content: table.replace('¥15/月', '¥12/月') }
  const report = auditOffers([item], [review], examplesPage, now, { test: quote })
  assert.equal(report.entries[0].status, 'review')
  assert.equal(report.summary.exampleIssues, 0)
  assert.deepEqual(report.summary.exampleCounts, {
    monthly: { total: 1, quoteMatches: 1 }, once: { total: 1, quoteMatches: 1 },
  })
  assert.deepEqual(report.examples.map(e => e.reference.period), ['monthly', 'once'])
  assert.ok(report.examples.every(e => e.evidence === 'manual_quote' && e.quoteDate === quote.date))
  assert.match(formatSummary(report), /月付 1\/1 · 不限时 1\/1/)
  const later = auditOffers([item], [review], examplesPage, new Date('2027-01-15T00:00:00Z'), { test: quote })
  assert.match(formatSummary(later), /128 GiB.*人工记录相符.*2026-12-15.*到期需复核/)
  assert.equal(hasAuditErrors(later), false)
})

test('manual examples never mix tiers, convert units, substitute a trial or fall back on stale article rows', () => {
  const offers = [...quote.offers, ['monthly', 25, 200, 'GB', '大包'], ['trial', 6.8, 20, 'GB', '试用包']]
  const altered = row => ({ ...examplesPage, content: examplesPage.content.replace('15 元 | 128 GiB', row) })
  for (const row of ['15 元 | 128 GB', '15 元 | 200 GB', '36 元 | 128 GiB', '6.8 元 | 20 GB', '15 元起 | 128 GiB']) {
    const report = auditOffers([item], [doc], altered(row), now, { test: { ...quote, offers } })
    assert.equal(report.examples[0].status, 'review')
    assert.equal(report.examples[1].status, 'quote_match')
    assert.equal(report.summary.exampleIssues, 1)
    assert.equal(hasAuditErrors(report), false)
  }
  const stale = auditOffers([item], [doc], examplesPage, now, { test: { ...quote, disabled: true, offers: [] } })
  assert.equal(stale.summary.exampleIssues, 2)
  const unrelated = auditOffers([item], [doc], altered('15 元 | 128 GB'), now, { other: quote })
  assert.equal(unrelated.examples[0].status, 'aligned')
  assert.equal(unrelated.examples[0].evidence, 'markdown')
})

test('remind on Shanghai day 30, without refreshing quotes or suppressing old price conflicts', () => {
  const checkAt = time => auditOffers([{ ...item, minPlanText: '19元 128G/月' }], [doc], page,
    new Date(time), { test: quote })
  const before = checkAt('2027-01-13T15:59:59Z')
  const after = checkAt('2027-01-13T16:00:00Z')
  assert.equal(before.manualQuotes.entries[0].ageDays, 29)
  assert.deepEqual(before.manualQuotes.due, [])
  assert.deepEqual(after.manualQuotes.due, ['test'])
  assert.equal(after.manualQuotes.entries[0].date, '2026-12-15')
  assert.equal(after.manualQuotes.entries[0].ageDays, 30)
  assert.equal(after.manualQuotes.entries[0].offers[0].unit, 'GiB')
  assert.equal(after.entries[0].status, 'review')
  assert.deepEqual(before.entries, after.entries)
  assert.equal(hasAuditErrors(after), false)
  const summary = formatSummary(after)
  assert.match(summary, /到期提醒.*样例/)
  assert.match(summary, /2026-12-15.*30 天.*128 GiB/)
  assert.match(summary, /同流量标价不同/)
})

test('manual quote validation keeps original periods and units and allows an empty disabled record', () => {
  const offers = [
    ...quote.offers, ['quarter', 52, 50, 'GB', '季付'], ['year', 99, 1, 'TiB', '年付'],
    ['trial', 0, 2, 'GB', '免费体验'], ['unclear', 80, 1.5, 'TB', '周期待核'],
  ]
  const report = auditManualQuotes([item], { test: { ...quote, offers } }, now)
  assert.deepEqual(report.issues, [])
  assert.equal(report.offerCount, 6)
  assert.deepEqual(report.entries[0].offers.map(o => o.period), offers.map(o => o[0]))
  const disabled = auditManualQuotes([item], { test: { ...quote, disabled: true, offers: [] } }, now)
  assert.deepEqual(disabled.issues, [])
  assert.equal(disabled.disabled, 1)
  assert.equal(disabled.listed, 0)
})

// Use both example prices for each cycle so only the billing rule can distinguish them.
function auditCycle(kind, nonExpiring, summary = examplesPage) {
  const offers = quote.offers.map(([, price, quota, unit]) => [kind, price, quota, unit, kind + '套餐'])
  const report = auditOffers([item], [doc], summary, now, { test: { ...quote, offers, nonExpiring } })
  assert.deepEqual(report.manualQuotes.issues, [], kind)
  assert.equal(report.manualQuotes.offerCount, offers.length, kind)
  return report
}

test('one-off offers match only once examples and retain their original cycle and unit', () => {
  const kinds = { once: '一次性', single: '一次性（未写明有效期）', onceAnnualReset: '一次付费（每年重置）' }
  for (const [kind, label] of Object.entries(kinds)) {
    const report = auditCycle(kind, true)
    assert.deepEqual(report.examples.map(e => e.status), ['review', 'quote_match'], kind)
    assert.deepEqual(report.examples[1].reference, {
      period: kind, price: 36, quota: 128, unit: 'GiB', name: kind + '套餐',
    }, kind)
    assert.ok(formatSummary(report).includes(kind + '套餐 ' + label + ' 36 元 128 GiB'), kind)
    const wrongUnit = { ...examplesPage, content: examplesPage.content.replace('36 元 | 128 GiB', '36 元 | 128 GB') }
    assert.equal(auditCycle(kind, true, wrongUnit).examples[1].status, 'review', kind)
  }
})

test('fixed terms, trials, unknown cycles and starting prices qualify for neither filter', () => {
  const kinds = {
    yearPack: '全年共享', days90: '90天共享', days365: '365天共享',
    quarter: '季付', halfYear: '半年付', year: '年付', threeYear: '三年付',
    daily30: '30天按日重置', daily90: '90天按日重置', daily365: '365天按日重置',
    trial: '试用', unclear: '周期未明确', starting: '起价（未标明付款周期）',
  }
  for (const [kind, label] of Object.entries(kinds)) {
    const report = auditCycle(kind, 'unknown')
    assert.deepEqual(report.examples.map(e => e.status), ['review', 'review'], kind)
    assert.ok(formatSummary(report).includes(kind + '套餐 ' + label + ' 15 元 128 GiB'), kind)
  }
})

test('flag malformed or unknown quotes without certifying partial rows or losing article evidence', () => {
  const invalidTiers = [
    null, [1], ['week', 5, 10, 'GB', '套餐'], ['monthly', -1, 10, 'GB', '套餐'],
    ['once', '15', 30, 'GB', '流量包'], ['quarter', 30, 0, 'TB', '套餐'],
    ['monthly', 15, 128, 'G', '套餐'], ['once', 15, 128, 'GiB', ' '], quote.offers[0],
  ]
  const invalidRows = [
    { date: '2026-02-29' }, { date: '2026-12-16' }, { date: '' }, { note: ' ' },
    { offers: [] }, { disabled: true }, { disabled: 'false' },
    ...invalidTiers.map(tier => ({ offers: [...quote.offers, tier] })),
  ]
  for (const record of [null, {}, [], { other: quote }, ...invalidRows.map(r => ({ test: { ...quote, ...r } }))]) {
    const report = auditOffers([item], [doc], page, now, record)
    assert.equal(hasAuditErrors(report), true)
    assert.equal(report.entries[0].status, 'aligned')
    assert.equal(report.manualQuotes.offerCount, 0)
  }
})

test('audit every visible listing in source order without serializing outbound URLs or credentials', () => {
  const report = auditRepository()
  const source = getAirportSummaryList(true)
  assert.deepEqual(report.entries.map(e => e.id), source.map(e => e.id))
  assert.equal(report.summary.total, source.length)
  assert.equal(Object.values(report.summary.counts).reduce((a, b) => a + b, 0), source.length)

  const records = JSON.parse(readFileSync(new URL('../docs/.vuepress/data/airport-quotes.json', import.meta.url), 'utf8'))
  const quotes = report.manualQuotes
  assert.deepEqual(quotes.issues, [])
  const active = Object.values(records).filter(row => !row.disabled)
  assert.equal(quotes.listed, active.length)
  assert.equal(quotes.disabled, Object.keys(records).length - active.length)
  assert.equal(quotes.offerCount, active.reduce((sum, row) => sum + row.offers.length, 0))
  for (const entry of quotes.entries) {
    const record = records[entry.id]
    assert.equal(entry.date, record.date, entry.id)
    assert.deepEqual(entry.offers.map(o => [o.period, o.price, o.quota, o.unit, o.name]), record.offers, entry.id)
  }

  for (const e of report.entries.filter(r => r.status === 'aligned')) {
    assert.equal(e.evidence, 'markdown')
    assert.ok(e.reference && e.sourceFile && e.articleDate && e.articleRows)
    assert.equal(e.issues.length, 0)
  }
  assert.doesNotMatch(JSON.stringify(report), /officialHref|purchaseHref|https?:\/\//)
})

test('read-only scheduled and manual workflow uploads both reports without publishing', () => {
  const require = createRequire(import.meta.url)
  const yaml = createRequire(require.resolve('gray-matter'))('js-yaml')
  const source = readFileSync(new URL('../.github/workflows/airport-offer-audit.yml', import.meta.url), 'utf8')
  const job = yaml.safeLoad(source)
  assert.deepEqual(job.permissions, { contents: 'read' })
  assert.equal(job.on.schedule.length, 1)
  assert.match(job.on.schedule[0].cron, /^\d+ \d+ \* \* \*$/)
  assert.ok('workflow_dispatch' in job.on)
  assert.doesNotMatch(source, /secrets\.|git push|git commit|contents: write|pull_request|deploy/)
  const steps = job.jobs.audit.steps
  assert.equal(steps[0].with['persist-credentials'], false)
  assert.ok(steps.findIndex(s => s.run?.includes('airport-public-evidence.mjs')) > 0)
  assert.match(steps.at(-2).run, /airport-offer-audit\.mjs --json/)
  assert.match(steps.at(-1).with.path, /airport-offer-audit\.json\n.*airport-public-evidence\.json/)
})
