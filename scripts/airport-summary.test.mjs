import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import test from 'node:test'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const evaluate = (source, names) => runInNewContext(`${stripTypeScriptTypes(source)
  .replace(/^import .*$/gm, '').replace(/^export /gm, '')}\n;({ ${names.join(', ')} })`)
const { airportSources, airportRanking, airportNewListings, getAirportSummaryList, getAirportRecommendationList, isDeferredAirport, orderAirportRecommendations } = evaluate(read('docs/.vuepress/data/airports.ts'), [
  'airportSources', 'airportRanking', 'airportNewListings', 'getAirportSummaryList', 'getAirportRecommendationList', 'isDeferredAirport', 'orderAirportRecommendations',
])
const { localizeAirportPrice, localizeAirportSource, localizeAirportRecord } = evaluate(read('docs/.vuepress/data/airports-i18n.ts'), [
  'localizeAirportPrice', 'localizeAirportSource', 'localizeAirportRecord',
])

test('Every summary stays concise without hiding price uncertainty or annual commitments', () => {
  for (const item of airportSources) {
    assert.ok(item.minPlanText.length <= 18, `${item.name}: ${item.minPlanText}`)
    assert.doesNotMatch(item.minPlanText, /[；;]/, `${item.name} combines plans in a compact summary`)
  }
  for (const id of ['xsus', '唯兔云']) {
    const item = airportSources.find(item => item.id === id)
    assert.equal(item.minPlanText, '现价待核实')
    assert.equal(localizeAirportSource(item).minPlanText, 'Price unverified')
    assert.match(item.description, /10元168GB|79.9元、每月45GB/)
    assert.match(localizeAirportSource(item).description, /CNY 10.*168 GB|CNY 79.90.*45 GB/)
  }
  const shenxing = airportSources.find(item => item.id === 'shenxing')
  assert.equal(shenxing.minPlanText, '现价待核实')
  assert.equal(shenxing.historicalPlansAsOf, '2026-10-02')
  assert.match(localizeAirportSource(shenxing).description, /20% off.*excluding the annual special/)
  assert.equal(airportSources.find(item => item.id === '龙猫云').minPlanText, '20元 100G/月')
  assert.equal(airportSources.find(item => item.id === 'liulianyun').minPlanText, '24元 140GB/月')
  assert.equal(airportSources.find(item => item.id === 'yunjiexian').minPlanText, '22元 150GB/月')
})

test('English compact prices retain a separator between price and traffic', () => {
  assert.equal(localizeAirportPrice('22元120GB/月'), 'CNY 22 120GB/month')
  assert.equal(localizeAirportPrice('8 元60g/月(年付)'), 'CNY 8 60GB/month(annual)')
  assert.equal(localizeAirportPrice('15元 128G/月'), 'CNY 15 128GB/month')
  assert.equal(localizeAirportPrice('96元/年 60GB/月'), 'CNY 96/year 60GB/month')
})

test('Display positions include new entries while source sales ranks remain unchanged', () => {
  assert.deepEqual(Array.from(airportRanking, item => item.rank), Array.from({ length: 69 }, (_, i) => i + 1))
  const listing = airportNewListings.find(item => item.id === 'yunjiexian')
  assert.equal(listing.rank, undefined)
  const before = [...airportRanking, ...airportNewListings]
  const after = getAirportSummaryList(true)
  assert.deepEqual(Array.from(after.slice(9, 13), item => item.id), ['龙猫云', 'yunjing', '迅达', 'yunjiexian'])
  assert.equal(after[10].rank, undefined)
  assert.equal(after[10].reviewHref, '/blog/yunjing/')
  assert.equal(after[10].minPlanText, '18元 100GiB/月')
  assert.equal(after[10].hasOneTimePackage, 'unknown')
  assert.equal(getAirportSummaryList().some(item => item.id === 'yunjing'), false)
  assert.equal(getAirportSummaryList(false, ['yunjing'])[10].id, 'yunjing')
  assert.deepEqual(Array.from(after.filter(item => item.id !== 'yunjing'), item => item.id),
    Array.from(getAirportSummaryList(false, airportNewListings.filter(item => item.id !== 'yunjing').map(item => item.id)), item => item.id))
  assert.equal(after.length, before.length)
  assert.equal(new Set(after.map(item => item.id)).size, after.length)
  assert.deepEqual(Array.from(after.filter(item => !['yunjing', 'yunjiexian'].includes(item.id)), item => item.id),
    Array.from(before.filter(item => !['yunjing', 'yunjiexian'].includes(item.id)), item => item.id))
  assert.equal(getAirportSummaryList().some(item => item.id === 'yunjiexian'), false)
  assert.equal(getAirportSummaryList(false, ['yunjiexian'])[11].id, 'yunjiexian')
  assert.equal(after[12].officialHref, 'https://ermaozi.yunjiexianaff.com/#/?code=MgYnd2LZ')
  assert.equal(localizeAirportRecord(after[12]).officialHref, after[12].officialHref)
  for (const name of ['AirportRankingTable', 'AirportDetailList']) {
    const source = read(`docs/.vuepress/components/${name}.vue`)
    assert.match(source, /getAirportRecommendationList\(props.includeNewListings, props.newListingIds\)/)
    assert.match(source, /v-for="\(item, index\) in (?:airports|group.items)"/)
    assert.match(source, /\{\{ (?:group.offset \+ )?index \+ 1 \}\}/)
    assert.doesNotMatch(source, /v-if="item.rank !== undefined"/)
  }
  assert.match(read('docs/blog/机场推荐/vpn.md'), /圆形数字仅为列表序号/)
})

test('云镜评测的 13 档价格、流量和官网入口与汇总一致', () => {
  const provider = getAirportSummaryList(true).find(row => row.id === 'yunjing')
  const { offers } = JSON.parse(read('docs/.vuepress/data/airport-quotes.json')).yunjing
  const article = read('docs/blog/机场推荐/2026/机场推荐云镜.md')
  assert.ok(article.includes('permalink: ' + provider.reviewHref + '\n'))
  assert.ok(article.includes('<AffiliateLink href="' + provider.officialHref + '">'))
  assert.match(article, /\[推广披露\]\(\/affiliate-disclosure\/\)/)
  const columns = ['monthly', 'quarter', 'halfYear', 'year']
  for (const [period, price, amount, unit, name] of offers) {
    if (period === 'onceAnnualReset') {
      assert.ok(article.includes('一次付 ' + price + ' 元，' + amount + ' ' + unit + '，每年重置'))
      continue
    }
    const line = article.split('\n').find(row => row.startsWith('| ' + name.replace('⭐', '') + ' |'))
    const cells = line.split('|').map(cell => cell.trim())
    assert.equal(cells[2], amount + ' ' + unit + '/月')
    assert.ok(columns.includes(period))
    assert.equal(cells[3 + columns.indexOf(period)], price + ' 元')
  }
})

test('Table columns keep their original widths and text can wrap without truncation', () => {
  const source = read('docs/.vuepress/components/AirportRankingTable.vue')
  for (const [name, width] of Object.entries({ name: 23, link: 8, bool: 10, plan: 24, short: 7, change: 11 })) {
    assert.match(source, new RegExp(`\\.airport-ranking-col-${name} \\{\\s+width: ${width}%;`))
  }
  assert.doesNotMatch(source, /text-overflow:\s*ellipsis|line-clamp|word-break:\s*keep-all/)
  assert.match(source, /class="airport-ranking-provider"/)
  assert.match(source, /universalShort: 'Sub\.'/)
  assert.match(source, /<th :title="labels.universal">\{\{ labels.universalShort \}\}<\/th>/)
  assert.match(read('docs/.vuepress/components/AirportPlanTable.vue'), /class="plan-name-content"/)
  assert.match(read('docs/.vuepress/components/AirportList.vue'), /\.airport-card-head \{[^}]*flex-wrap: wrap;/s)
  assert.match(read('docs/.vuepress/styles/index.css'), /\.vp-doc-container \.vp-doc-meta > p \{[^}]*flex-wrap: wrap;/s)
})


test('Lumo preserves annual quota, unknown terms and exact referral links in both locales', () => {
  const lumo = airportRanking.find(item => item.id === 'lumo')
  assert.equal(lumo.rank, 16)
  assert.equal(lumo.rankChangeLabel, '新上')
  assert.equal(airportRanking.find(item => item.id === 'huanqiuti').rank, 17)
  assert.equal(lumo.universalSubscription, 'unknown')
  assert.equal(lumo.hasOneTimePackage, 'unknown')
  assert.equal(lumo.plans.length, 4)
  const english = localizeAirportRecord(lumo)
  assert.equal(english.name, 'Lumo')
  assert.equal(english.plans[0].traffic, '365 GiB/year')
  assert.equal(english.plans[0].priceText, '¥119/year')
  assert.equal(english.plans[1].traffic, '150 GiB/month')
  assert.match(english.description, /unverified/)
  assert.deepEqual(Array.from(lumo.plans, p => p.priceText), ['¥119/年', '¥29/月', '¥45/月', '¥79/月'])
  for (const p of lumo.plans) {
    assert.equal(p.type, '周期订阅')
    assert.notEqual(p.oneTime, true)
    assert.equal(p.purchaseHref, 'https://s1.lumo-invite.com/sign-up/?code=Duy8hdoL')
  }
  assert.equal(lumo.officialHref, 'https://s1.lumo-invite.com/sign-up/?code=Duy8hdoL')
  const logo = airportSources.find(item => item.id === 'lumo')
  assert.equal(logo.imageFit, 'contain')
  assert.equal(localizeAirportSource(logo).imageAlt, 'Lumo logo')
})


test('XXYUN supports universal subscriptions and preserves tiers and the exact referral', () => {
  const item = airportRanking.find(item => item.id === 'xxyun')
  assert.equal(item.rank, 3)
  assert.equal(item.officialHref, 'https://www.xxyun.ai/?code=HOWnn58c')
  assert.equal(item.universalSubscription, true)
  assert.equal(item.plans.length, 5)
  const english = localizeAirportRecord(item)
  assert.equal(english.name, 'XXYUN')
  assert.equal(item.minPlanText, '9.99元100G/月')
  assert.doesNotMatch(english.minPlanText, /Historical/)
  assert.equal(english.universalSubscription, true)
  assert.deepEqual(Array.from(english.plans, p => p.name),
    ['Entry plan', 'Standard plan', 'Premium plan', '500G one-time', '2888G one-time'])
  assert.deepEqual(Array.from(item.plans, p => p.priceText),
    ['¥9.99/月', '¥19.90/月', '¥39.90/月', '¥66.66/次', '¥199.00/次'])
  assert.deepEqual(Array.from(item.plans, p => Boolean(p.oneTime)), [false, false, false, true, true])
  assert.match(english.description, /new users 10% off/)
})

test('Dalaoyun keeps annual billing separate from monthly prices and preserves the newer one-time packages', () => {
  const item = airportNewListings.find(item => item.id === 'dalaoyun')
  assert.ok(item)
  assert.equal(item.rank, undefined)
  assert.equal(airportRanking.length, 69)
  assert.equal(item.minPlanText, '15元 50GB/月')
  assert.equal(item.universalSubscription, false)
  assert.equal(item.hasOneTimePackage, true)
  assert.equal(item.officialHref, 'https://ermaozi.dalaoyunaff.com/#/?code=sEyr5n3v')
  assert.deepEqual(Array.from(item.plans, plan => [plan.priceText, plan.traffic, Boolean(plan.oneTime)]), [
    ['¥96/年', '60GB/月', false],
    ['¥15/月', '50GB/月', false],
    ['¥19.99/月', '100GB/月', false],
    ['¥25/月', '150GB/月', false],
    ['¥43/月', '300GB/月', false],
    ['¥73/月', '600GB/月', false],
    ['¥268/次', '200GB', true],
    ['¥498/次', '500GB', true],
  ])
  assert.match(item.plans[0].billingCycle, /一次支付96元/)
  assert.match(item.plans[1].features.join(' '), /不可用优惠券/)
  const english = localizeAirportRecord(item)
  assert.equal(english.name, 'Dalaoyun')
  assert.match(english.description, /No independent tests or checkout verification/)
  assert.equal(english.plans[0].billingCycle, 'Annual; CNY 96 upfront')
  assert.match(english.plans[6].features[0], /no monthly reset/)
  assert.doesNotMatch(JSON.stringify({ name: english.name, description: english.description,
    minPlanText: english.minPlanText, plans: english.plans,
    card: localizeAirportSource(airportSources.find(item => item.id === 'dalaoyun')),
  }), /[\u3400-\u9fff]/u)
  for (const file of ['docs/blog/机场推荐/2026/机场推荐大佬云.md', 'docs/en/blog/proxy-reviews/2026/机场推荐大佬云.md']) {
    const article = read(file)
    assert.match(article, /2026-09-23 15:13:41/)
    assert.match(article, /2026-09-23 16:17:30/)
    assert.match(article, /AffiliateLink href="https:\/\/ermaozi\.dalaoyunaff\.com\/#\/\?code=sEyr5n3v"/)
    assert.doesNotMatch(article, /commissionRate|commission.*50|50%.*commission|50%循环|50%.*佣金/)
  }
})


test('XXYUN plan refresh preserves creation date and the independent redacted speed-test timestamp', () => {
  for (const path of ['docs/blog/机场推荐/2026/机场推荐xxyun.md', 'docs/en/blog/proxy-reviews/2026/机场推荐xxyun.md']) {
    const article = read(path)
    assert.match(article, /createTime: 2026\/11\/09 00:00:00/)
    assert.match(article, /updateTime: 2026\/11\/23 \d{2}:\d{2}:\d{2}/)
    assert.match(article, /2026-11-09 12:01:49 CST/)
    assert.match(article, /\/images\/xxyun\/speed-20261109-redacted\.png/)
    assert.match(article, /=1280x1174/)
    assert.doesNotMatch(article, /2025-02-14/)
    assert.match(article, /https:\/\/www\.xxyun\.ai\/\?code=HOWnn58c/)
    assert.doesNotMatch(article, /本次重写：|Rewritten on/)
  }
})

test('The three English comparison rows resolve the same plans as Chinese without changing original entries', () => {
  const source = path => stripTypeScriptTypes(read(path)).replace(/^import .*$/gm, '').replace(/^export /gm, '')
  const listing = runInNewContext(source('docs/.vuepress/data/airport-listing.ts') + '\n;({listing,quoteDate})', {
    data: JSON.parse(read('docs/.vuepress/data/airport-quotes.json')),
    reviewData: JSON.parse(read('docs/.vuepress/data/airport-review-prices.json')),
  })
  const { localizeEnglishComparisonRecord } = runInNewContext(source('docs/.vuepress/data/airports-i18n.ts') + '\n;({localizeEnglishComparisonRecord})', listing)
  for (const [id, price, traffic, historical] of [
    ['阿达西', /CNY 3.*30 days/, /10GB/, false],
    ['网际快车', /CNY 24/, /100GB.*expiry/, false],
    ['冲上云霄', /Historical: CNY 10\/30 days/, /300GB/, true],
  ]) {
    const raw = getAirportSummaryList().find(item => item.id === id)
    const resolved = listing.listing(raw)
    const english = localizeEnglishComparisonRecord(raw)
    assert.match(english.minPlanText, price, id)
    assert.match(english.minPlanText, traffic, id)
    assert.equal(!!english.historicalPlansAsOf, historical, id)
    assert.equal(english.plans.length, resolved.plans.length, id)
    assert.doesNotMatch(english.plans[0].name, /^Plan \d+$/, id)
    if (id === '阿达西') assert.match(english.plans[0].features.join(' '), /50 Mbps/)
    if (id === '网际快车') assert.match(english.plans[0].features.join(' '), /until the data is used up/)
    assert.equal(english.officialHref, raw.officialHref, id)
    assert.equal(english.reviewHref, raw.reviewHref, id)
    if (!historical) assert.match(english.description, /2026-12-15/, id)
  }
})

test('Punyo is appended as a new unranked listing with matching bilingual plans and assets', () => {
  const provider = getAirportSummaryList(true).at(-1)
  assert.equal(provider.id, 'punyo')
  assert.equal(provider.rank, undefined)
  assert.equal(provider.minPlanText, '15元 150GB/月')
  assert.equal(provider.universalSubscription, true)
  assert.equal(provider.hasOneTimePackage, true)
  assert.equal(provider.plans.length, 10)
  assert.equal(provider.plans.filter(plan => plan.oneTime).length, 4)
  assert.equal(provider.officialHref, 'https://punyo.top/#/register?invite=ICpqqoi3')
  assert.equal(localizeAirportRecord(provider).plans[0].priceText, '¥15/month')
  for (const path of ['docs/blog/机场推荐/2026/机场推荐punyo.md', 'docs/en/blog/proxy-reviews/2026/机场推荐punyo.md']) {
    const article = read(path)
    assert.ok(article.includes('<AffiliateLink href="' + provider.officialHref + '">'))
    assert.ok(article.includes('https://t.me/Punyo1/19'))
    assert.ok(article.includes('/images/punyo/offer.webp'))
    for (const amount of ['40.50', '67.50', '144', '240', '20', '58', '88', '168']) assert.ok(article.includes(amount))
  }
  assert.match(read('docs/en/blog/proxy-reviews/vpn.md'), /\['dalaoyun', 'punyo'\]/)
})

test('Recommendation default order is stable, does not alter source data, and groups all existing entries', () => {
  const original = getAirportSummaryList(true)
  const current = getAirportRecommendationList(true)
  const primary = current.filter(item => !isDeferredAirport(item.id))
  const deferred = current.filter(item => isDeferredAirport(item.id))
  assert.equal(primary.length, 57)
  assert.equal(deferred.length, 16)
  assert.deepEqual(Array.from(primary, item => item.id), [
    'flybit','xsus','xxyun','网际快车','cocoduck','阿达西','百变小樱','冲上云霄','龙猫云','青云梯',
    '智联网络','edge-x','大哥云','星岛梦','随便云','u1s1','影子云','gwcloud','灯塔cloud','uuone',
    '加速啦','锦云','tnt','全球云','无忧链接','huanqiuti','闪狐云','shandianshu','civetnet','极连云','纵云梯',
    '梯子云','速界','lumo','kuajiecloud','liulianyun','twilight','山水云','光年梯','shenxing','云图高速','miaomiaoyun',
    'invisible','firefly','梦想云','二猫云','一翻云','寰宇云','superbiu','浪网','可信云','sogo云','边缘节点',
    '掌中世界','yunjing','punyo','光速云',
  ])
  assert.deepEqual(Array.from(deferred, item => item.id), [
    '老头vpn','runway','迅达','yunjiexian','唯兔云','danke','cyberguard','白羊星','瞬云','ssone','_99bar','aladdin','好鸭云','xxai','快狸','dalaoyun',
  ])
  for (const id of ['runway', '迅达']) {
    assert.equal(current.find(item => item.id === id)?.officialEntryPending, true)
    assert.equal(isDeferredAirport(id), true)
    assert.equal(current.find(item => item.id === id)?.minPlanText, '现价待核实')
    assert.match(localizeAirportSource(airportSources.find(item => item.id === id)).description, /high-risk alert/)
  }
  for (const item of current) {
    const prior = original.find(row => row.id === item.id)
    assert.equal(item.officialHref, prior.officialHref)
    assert.equal(item.reviewHref, prior.reviewHref)
    assert.equal(item.rank, prior.rank)
    assert.equal(item.plans, prior.plans)
    if (!item.newListing) assert.equal(item.rankChangeLabel, undefined)
  }
  const en = getAirportRecommendationList(false, ['dalaoyun','punyo'])
  assert.equal(en.filter(item => !isDeferredAirport(item.id)).length, 56)
  assert.equal(en.filter(item => isDeferredAirport(item.id)).length, 15)
  const cards = orderAirportRecommendations(airportSources.filter(item => item.image && item.reviewHref))
  assert.equal(cards.filter(item => !isDeferredAirport(item.id)).length, 45)
  assert.equal(cards.filter(item => isDeferredAirport(item.id)).length, 11)
  assert.deepEqual(Array.from(cards.slice(0,3), item => item.id), ['flybit','xsus','xxyun'])
})
