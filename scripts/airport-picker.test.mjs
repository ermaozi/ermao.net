import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

function load(name, exports, scope = {}) {
  const source = readFileSync(new URL('../docs/.vuepress/data/' + name + '.ts', import.meta.url), 'utf8')
  const js = stripTypeScriptTypes(source).replace(/^import .*$/gm, '').replace(/^export /gm, '')
  return runInNewContext(js + '\n;({ ' + exports + ' })', scope)
}
const { airportRecords, getAirportSummaryList } = load('airports', 'airportRecords, getAirportSummaryList')
const { selectorSourceDates } = load('selector-source-dates', 'selectorSourceDates')
const selector = load('connection-selector', 'monthlyCny, trafficGb', { airportRecords, selectorSourceDates })
const { pickPlan, requiresReview } = load('airport-picker', 'pickPlan, requiresReview', selector)
const all = getAirportSummaryList(true)
const get = id => all.find(entry => entry.id === id)
const flybit = get('flybit')

test('price and quota must be met by the same plan, including exact boundaries', () => {
  assert.equal(pickPlan(flybit, 'monthly', 15, 129), undefined)
  assert.deepEqual({ ...pickPlan(flybit, 'monthly', 22, 192) }, { price: 22, traffic: 192, title: '每月-192G' })
  assert.deepEqual({ ...pickPlan(flybit, 'once', 36, 128) }, { price: 36, traffic: 128, title: '不限时-128G' })
  assert.equal(pickPlan(flybit, 'once', 35, 0), undefined)
  assert.equal(pickPlan(flybit, 'once', 0, 256).price, 68)
  assert.equal(pickPlan({ ...flybit, plans: [...flybit.plans].reverse() }, 'monthly', 0, 0).price, 15)
  assert.equal(pickPlan(get('xxyun'), 'monthly', 9.99, 100).price, 9.99)
  assert.equal(pickPlan(get('xxyun'), 'once', 66.65, 500), undefined)
  assert.equal(pickPlan(get('xxyun'), 'once', 66.66, 500).price, 66.66)
  assert.equal(pickPlan(get('yunjiexian'), 'monthly', 21, 60), undefined)
  assert.equal(pickPlan(get('yunjiexian'), 'monthly', 22, 150).price, 22)
  assert.equal(pickPlan(get('yunjiexian'), 'once', 99, 80).price, 99)
})

test('a separately quoted monthly price stays distinct from annualized costs and ambiguous ranges', () => {
  assert.equal(pickPlan(get('梯子云'), 'monthly', 0, 0).price, 25)
  assert.equal(pickPlan(get('梯子云'), 'monthly', 24, 0), undefined)
  assert.equal(pickPlan(get('twilight'), 'monthly', 20, 120), undefined)
  assert.equal(pickPlan(get('cyberguard'), 'monthly', 18, 100).price, 18)
  for (const priceText of ['¥96/年；¥8/月', '¥8/月；¥9/月', '¥8/月；¥96/年（折合¥8/月）']) {
    assert.equal(pickPlan({ ...flybit, plans: [{ ...flybit.plans[0], priceText }] }, 'monthly', 0, 0), undefined)
  }
})

test('unsupported, historical and conflicting records stay in the overview only', () => {
  assert.equal(all.length, 73)
  for (const id of ['xsus', 'danke', 'superbiu', 'runway', '迅达', '网际快车', '梦想云', '二猫云', '快狸', 'sogo云', '唯兔云', '无忧链接', '大哥云']) {
    assert.equal(requiresReview(get(id)), true, id)
    for (const mode of ['monthly', 'once']) assert.equal(pickPlan(get(id), mode, 0, 0), undefined, id)
  }
  for (const fields of [{ promotionReplacement: 'other' }, { historicalPlansAsOf: '2026-03-01' }, { reviewHref: '#' }, { minPlanText: '现价待核实' }]) {
    assert.equal(requiresReview({ ...flybit, ...fields }), true)
  }
  assert.equal(requiresReview(flybit), false)
  assert.equal(pickPlan(get('一翻云'), 'monthly', 0, 0), undefined, 'never infer a plan from minPlanText')
  assert.equal(pickPlan(get('uuone'), 'once', 0, 0), undefined, 'price is discounted')
  assert.equal(pickPlan(get('浪网'), 'monthly', 18, 0), undefined, 'no first-order coupon')
  assert.equal(pickPlan(get('firefly'), 'monthly', 8, 60), undefined, 'no annual average')
})

test('reject non-CNY, annual, promotional, incomplete, or contradictory terms', () => {
  for (const mode of ['monthly', 'once']) {
    const base = flybit.plans.find(plan => !!plan.oneTime === (mode === 'once'))
    const pick = fields => pickPlan({ ...flybit, plans: [{ ...base, ...fields }] }, mode, 0, 0)
    for (const fields of [
      { currency: 'USD' }, { priceText: '$15/月' }, { priceText: '¥96/年（折合¥8/月）' },
      { priceText: '¥0/月' }, { priceText: '¥5–20/月' }, { priceText: '待核实' },
      { billingCycle: '年付' }, { name: '首单特价' }, { features: ['原价：¥99'] },
      { traffic: '每日60GB，共1800GB' }, { traffic: '待核实' }, { traffic: '无限流量' },
      { traffic: '0G' }, { traffic: '128GB/年' }, { oneTime: mode !== 'once' },
    ]) assert.equal(pick(fields), undefined, JSON.stringify(fields))
    assert.equal(pick({ traffic: mode === 'once' ? '1TB' : '1TB/月' }).traffic, 1024)
    assert.equal(pick({ traffic: mode === 'once' ? '128GB/月' : '128GB，不限时不过期' }), undefined)
    assert.equal(pickPlan(flybit, mode, NaN, 0), undefined)
    assert.equal(pickPlan(flybit, mode, 0, -1), undefined)
  }
})

test('every match comes from a single named row of the original, unmodified catalog', () => {
  const original = JSON.stringify(all)
  for (const mode of ['monthly', 'once']) {
    let count = 0
    for (const airport of all) {
      const best = pickPlan(airport, mode, 0, 0)
      if (!best) continue
      count++
      assert.ok(best.price > 0 && best.traffic > 0)
      assert.ok(airport.plans.some(p => p.name === best.title && !!p.oneTime === (mode === 'once')))
      assert.equal(pickPlan(airport, mode, best.price - 0.01, 0), undefined)
    }
    assert.ok(count > 0)
    console.log(mode + ': ' + count + ' of ' + all.length + ' providers have comparable plans')
  }
  assert.equal(JSON.stringify(all), original)
})

const rawData = JSON.parse(readFileSync(new URL('../docs/.vuepress/data/airport-quotes.json', import.meta.url), 'utf8'))
const reviewData = JSON.parse(readFileSync(new URL('../docs/.vuepress/data/airport-review-prices.json', import.meta.url), 'utf8'))
const { listing, quoteDate, findOffer } = load('airport-listing', 'listing, quoteDate, findOffer', { data: rawData, pickPlan, reviewData })

test('dated price snapshots belong to the comparison page and leave historical reviews intact', () => {
  const snapshot = JSON.stringify(all)
  const displayed = all.map(listing)
  const verified = displayed.filter(quoteDate)
  const expected = Object.entries(rawData).filter(([id, q]) => !q.disabled && q.offers.length && !get(id)?.officialEntryPending)
  assert.deepEqual(Array.from(verified, v => v.id).sort(), expected.map(([id]) => id).sort())
  assert.equal(verified.reduce((s, i) => s + i.plans.length, 0), expected.reduce((s, [, q]) => s + q.offers.length, 0))
  assert.equal(listing(get('xsus')).minPlanText, '12元 168GB/月')
  assert.equal(listing(get('大哥云')).minPlanText, '19.9元 100GB/月')
  assert.equal(listing(get('网际快车')).minPlanText, '24元 100GB 不限时')
  assert.equal(listing(get('灯塔cloud')).minPlanText, '69.99元/季 80GB/30天')
  const longmao = listing(get('龙猫云'))
  assert.equal(quoteDate(longmao), '2027-01-01')
  assert.equal(longmao.minPlanText, '20元 100GB/月')
  assert.equal(findOffer(get('龙猫云'), 'monthly', 19, 100), undefined)
  assert.equal(findOffer(get('龙猫云'), 'monthly', 20, 100).price, 20)
  assert.equal(findOffer(get('龙猫云'), 'monthly', 180, 1000).price, 180)
  assert.equal(findOffer(get('shenxing'), 'monthly', 0, 0), undefined)
  assert.equal(reviewData['龙猫云'].summary, '15元/月 100GB/月')
  assert.equal(listing(get('ssone')).officialHref, get('ssone').officialHref)
  const ssone = listing(get('ssone'))
  assert.ok(quoteDate(ssone))
  assert.equal(ssone.plans.length, 28)
  assert.equal(findOffer(ssone, 'monthly', 15, 60).price, 15)
  assert.equal(findOffer(ssone, 'once', 0, 0), undefined)
  assert.equal(ssone.hasOneTimePackage, false)
  assert.equal(ssone.plans.find(p => p.price === 150 && p.name.includes('团队计划')).traffic, '5000GB/月')
  for (const price of [200, 388, 488])
    assert.equal(ssone.plans.find(p => p.price === price).traffic, '5000GB/年')
  for (const provider of verified) {
    assert.equal(provider.historicalPlansAsOf, undefined)
    assert.equal(quoteDate(provider), rawData[provider.id].date)
    assert.equal(provider.hasOneTimePackage === true, !!findOffer(provider, 'once', 0, 0), provider.id)
    assert.ok(provider.plans.every(p => p.price > 0 && p.traffic && p.priceText && p.name))
    assert.equal(provider.officialHref, get(provider.id).officialHref)
  }
  assert.equal(JSON.stringify(all), snapshot)
})

test('checkout cycles, trial prices, and unconfirmed quotas are kept out of matching', () => {
  assert.equal(findOffer(get('灯塔cloud'), 'monthly', 100, 0), undefined)
  assert.equal(findOffer(get('灯塔cloud'), 'once', 650, 1000).price, 650)
  assert.equal(findOffer(get('灯塔cloud'), 'once', 650, 1001), undefined)
  assert.equal(findOffer(get('网际快车'), 'once', 7, 0), undefined)
  assert.equal(findOffer(get('网际快车'), 'once', 24, 100).price, 24)
  assert.equal(findOffer(get('随便云'), 'once', 28, 100).price, 28)
  assert.equal(findOffer(get('flybit'), 'monthly', 15, 128).amount, '128 GiB')
  assert.equal(findOffer(get('flybit'), 'monthly', 15, 129), undefined)
  assert.equal(findOffer(get('flybit'), 'once', 238, 1024).amount, '1 TiB')
  assert.equal(findOffer(get('xsus'), 'monthly', 10, 168), undefined)
  assert.equal(findOffer(get('xsus'), 'monthly', 12, 168).price, 12)
  assert.equal(findOffer(get('xsus'), 'once', 65, 188).price, 65)
  assert.equal(findOffer(get('梦想云'), 'monthly', 8.8, 100).price, 8.8)
  assert.equal(findOffer(get('uuone'), 'monthly', 18, 150), undefined)
  assert.equal(findOffer(get('大哥云'), 'monthly', 17, 15), undefined)
  for (const mode of ['monthly', 'once'])
    console.log('displayed ' + mode, all.filter(item => findOffer(item, mode, 0, 0)).length)
})

test('payment and expiry are independent, and a starting price is not a monthly quote', () => {
  const data = {
    sample: { offers: [['starting', 18.8, 150, 'GB', '起价'], ['unclear', 10, 68, 'GB', '重置待核']] },
  }
  const sample = load('airport-listing', 'findOffer', { data, reviewData, pickPlan })
  for (const mode of ['monthly', 'once']) assert.equal(sample.findOffer({ id: 'sample' }, mode, 0, 0), undefined)
  const biu = listing(get('superbiu'))
  assert.equal(biu.plans.find(p => p.price === 178).traffic, '240GB/年')
  assert.equal(biu.plans.find(p => p.price === 178).priceText, '178元/年')
  assert.equal(biu.plans.find(p => p.price === 54).traffic, '30GB/月')
  assert.equal(findOffer(get('superbiu'), 'monthly', 25, 0), undefined)
  assert.equal(findOffer(get('superbiu'), 'once', 0, 0), undefined)
  assert.equal(findOffer(get('山水云'), 'once', 30, 100), undefined)
  assert.equal(findOffer(get('锦云'), 'once', 99, 100).price, 99)
  assert.equal(findOffer(get('miaomiaoyun'), 'once', 26, 100), undefined)
  assert.equal(findOffer(get('影子云'), 'once', 118, 188).price, 118)
  assert.equal(findOffer(get('加速啦'), 'monthly', 20, 500).period, '30天')
  assert.equal(findOffer(get('加速啦'), 'monthly', 30, 600), undefined)
  assert.equal(findOffer(get('纵云梯'), 'monthly', 29, 10), undefined)
  assert.equal(findOffer(get('阿达西'), 'monthly', 3, 11), undefined)
  assert.equal(findOffer(get('阿达西'), 'monthly', 3, 10).period, '30天')
})

test('high-risk Pinhaolian and Xunda retain archived evidence but never match a purchasable offer', () => {
  assert.ok(rawData.runway.offers.some(row => row[0] === 'monthly' && row[1] === 19.9 && row[2] === 50))
  assert.ok(rawData.runway.offers.some(row => row[0] === 'once' && row[1] === 70 && row[2] === 150))
  for (const id of ['runway', '迅达']) {
    const source = get(id)
    assert.equal(source.officialEntryPending, true, id)
    assert.equal(requiresReview(source), true, id)
    assert.equal(quoteDate(source), undefined, id)
    assert.equal(quoteDate(listing(source)), undefined, id)
    for (const mode of ['monthly', 'once']) {
      assert.equal(findOffer(source, mode, 0, 0), undefined, id)
      assert.equal(pickPlan(source, mode, 0, 0), undefined, id)
    }
  }
})

test('quoted monthly and one-time tiers match their own price, allowance and unit', () => {
  for (const [id, mode, price, quota] of [
    ['随便云', 'monthly', 10, 68],
    ['影子云', 'monthly', 18.8, 150],
    ['掌中世界', 'once', 589, 5550],
    ['miaomiaoyun', 'once', 88, 100],
    ['云图高速', 'once', 78, 100],
    ['一翻云', 'monthly', 20, 150],
    ['一翻云', 'once', 100, 100],
    ['civetnet', 'once', 100, 100],
    ['huanqiuti', 'monthly', 19, 110],
    ['huanqiuti', 'once', 39, 30],
  ]) {
    const source = get(id)
    const label = id + ' ' + mode
    assert.ok(quoteDate(source), label)
    const match = findOffer(source, mode, price, quota)
    assert.ok(match, label)
    assert.deepEqual([match.price, match.traffic, match.amount], [price, quota, quota + ' GB'], label)
    assert.equal(findOffer(source, mode, price - 0.01, quota), undefined, label)
    if (mode === 'once') assert.equal(listing(source).hasOneTimePackage, true, id)
  }
})

test('annual payments and 365-day allowances are distinct from monthly and one-time offers', () => {
  const civet = get('civetnet')
  const annual = listing(civet).plans.find(p => p.price === 97 && p.billingCycle === '年付')
  assert.ok(annual, '灵猫网络年付小包')
  assert.equal(annual.priceText, '97元/年')
  assert.equal(annual.traffic, '60GB/月')
  assert.equal(findOffer(civet, 'monthly', 8.09, 60), undefined)
  const globe = get('huanqiuti')
  for (const [price, quota] of [[86, 80], [299, 400]]) {
    const pack = listing(globe).plans.find(p => p.price === price && p.traffic === quota + 'GB/365天')
    assert.ok(pack, '环球梯 ' + price + ' 元 365 天档')
    assert.equal(pack.oneTime, false)
    assert.equal(findOffer(globe, 'once', price, quota), undefined)
  }
})

test('review editions fill the missing tables without certifying old prices', () => {
  const original = JSON.stringify(all)
  const displayed = all.map(listing)
  const catalog = displayed.filter(item => !item.promotionReplacement)
  assert.ok(catalog.every(item => item.plans.length))
  for (const [id, review] of Object.entries(reviewData)) {
    const entry = get(id)
    assert.ok(entry, id)
    assert.match(review.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(new Date(review.date).toISOString().slice(0, 10), review.date)
    assert.ok(readFileSync(new URL('../' + review.source, import.meta.url), 'utf8').length)
    if (review.rows) {
      assert.equal(new Set(review.rows.map(row => row.join('|'))).size, review.rows.length)
      for (const row of review.rows) {
        assert.equal(row.length, 5)
        assert.ok(row.every(value => typeof value === 'string' && value.trim()))
        for (const amount of row[1].split('；')) assert.match(amount, /^\d+(?:\.\d+)?元(?:\/(?:\d+天|月|季|半年|年|两年|三年))?$/)
      }
    }
    if (rawData[id] && !entry.officialEntryPending) continue
    const record = listing(entry)
    assert.equal(record.historicalPlansAsOf, review.date)
    assert.equal(record.officialHref, entry.officialHref)
    assert.equal(record.plans.length, review.rows?.length ?? entry.plans.length)
    assert.equal(quoteDate(record), undefined)
    for (const kind of ['monthly', 'once']) assert.equal(findOffer(entry, kind, 0, 0), undefined, id)
  }
  assert.equal(JSON.stringify(all), original)
})

test('review summaries separate trials, annual totals, explicit support and unknown expiry', () => {
  assert.equal(reviewData['冲上云霄'].summary, '10元/30天 300GB')
  assert.equal(reviewData['快狸'].summary, '15元/月 50GB/月')
  assert.equal(reviewData['快狸'].nonExpiring, true)
  assert.equal(listing(get('快狸')).hasOneTimePackage, true)
  assert.equal(findOffer(get('快狸'), 'once', 0, 0), undefined)
  assert.equal(reviewData['一翻云'].rows[0][1], '30元/月；86元/季；162元/半年；306元/年；576元/两年；756元/三年')
  assert.equal(reviewData.runway.summary, '品牌待核')
  assert.equal(reviewData.u1s1.nonExpiring, true)
  assert.equal(reviewData['sogo云'].universal, true)
  assert.equal(reviewData['二猫云'].nonExpiring, false)
  const reopened = listing(get('二猫云'))
  assert.notEqual(reopened.officialEntryPending, true)
  assert.equal(reopened.minPlanText, '20元 130GB/月')
  assert.equal(findOffer(reopened, 'once', 199, 200).price, 199)
  assert.equal(findOffer(reopened, 'once', 0, 500), undefined)
  assert.equal(findOffer(get('白羊星'), 'once', 155, 300).price, 155)
  assert.equal(findOffer(get('白羊星'), 'once', 388, 3000).price, 388)
  assert.equal(listing(get('影子云')).plans.find(p => p.price === 808.8).priceText, '808.8元/两年')
  assert.match(reopened.officialHref, /^https:\/\//)
  for (const id of ['一翻云', 'xxai', 'ssone']) assert.equal(reviewData[id].nonExpiring, 'unknown')
  assert.equal(reviewData.ssone.rows.length, 6)
  assert.equal(reviewData.ssone.rows.at(-1)[2], '5000GB/年')
  assert.equal(listing(get('ssone')).officialHref, get('ssone').officialHref)
  const paused = { ...get('flybit'), officialEntryPending: true }
  assert.equal(quoteDate(paused), undefined)
  assert.equal(findOffer(paused, 'monthly', 0, 0), undefined)
  assert.equal(listing(paused).officialEntryPending, true)
})

test('shop price cards keep daily limits, monthly allowances and annual pools separate', () => {
  const edge = get('edge-x')
  assert.equal(listing(edge).minPlanText, '22.8元 200GB/月')
  assert.equal(findOffer(edge, 'monthly', 22.8, 200).price, 22.8)
  assert.equal(findOffer(edge, 'monthly', 22.8, 201), undefined)
  assert.equal(findOffer(edge, 'monthly', 34.8, 300).price, 34.8)
  assert.equal(findOffer(edge, 'monthly', 0, 800), undefined)
  assert.equal(findOffer(edge, 'once', 0, 0), undefined)
  const plan = (id, price) => listing(get(id)).plans.find(p => p.price === price)
  assert.equal(plan('edge-x', 128.8).priceText, '128.8元/半年')
  assert.equal(plan('edge-x', 168).traffic, '800GB/年')
  assert.equal(plan('白羊星', 500).priceText, '500元/三年')
  assert.equal(plan('白羊星', 500).traffic, '230GB/月')
  assert.equal(plan('网际快车', 28).traffic, '60GB/天')
  assert.equal(plan('网际快车', 68).priceText, '68元/90天')
  assert.equal(findOffer(get('网际快车'), 'monthly', 0, 0), undefined)
  assert.equal(findOffer(get('网际快车'), 'once', 28, 101), undefined)
  assert.equal(findOffer(get('cocoduck'), 'monthly', 15, 100), undefined)
  assert.equal(findOffer(get('cocoduck'), 'monthly', 17, 100).price, 17)
  assert.equal(plan('cocoduck', 170).traffic, '100GB/月')
  assert.equal(listing(get('cocoduck')).hasOneTimePackage, 'unknown')
  assert.equal(findOffer(get('cocoduck'), 'once', 0, 0), undefined)
  assert.equal(findOffer(get('云图高速'), 'monthly', 20, 150).price, 20)
  assert.equal(findOffer(get('云图高速'), 'once', 78, 101), undefined)
})

test('云镜 13 个官网标价按周期筛选，Air 一次付费、每年重置', () => {
  const source = get('yunjing')
  const item = listing(source)
  assert.ok(quoteDate(item))
  assert.equal(item.universalSubscription, true)
  assert.equal(item.hasOneTimePackage, true)
  assert.equal(item.plans.length, 13)
  assert.equal(item.minPlanText, '18元 100GiB/月')
  for (const [name, quota, prices] of [
    ['Core', 100, [18, 49, 96, 188]],
    ['Prime⭐', 200, [36, 98, 188, 338]],
    ['Ultra', 300, [49, 139, 259, 459]],
  ]) {
    const plans = item.plans.filter(p => p.name === name)
    assert.deepEqual(Array.from(plans, p => p.price), prices)
    assert.deepEqual(Array.from(plans, p => p.billingCycle), ['月付', '季付', '半年付', '年付'])
    assert.ok(plans.every(p => p.traffic === quota + 'GiB/月'))
    const match = findOffer(source, 'monthly', prices[0], quota)
    assert.equal(match.title, name)
    assert.equal(match.amount, quota + ' GiB')
    assert.equal(findOffer(source, 'monthly', prices[0] - 1, quota), undefined)
  }
  const air = item.plans.find(p => p.name === 'Air')
  assert.deepEqual([air.priceText, air.traffic, air.billingCycle, air.oneTime], ['59元', '180GiB/年', '一次付费', true])
  assert.match(air.features[0], /每年重置/)
  const match = findOffer(source, 'once', 59, 180)
  assert.deepEqual([match.title, match.price, match.amount, match.period], ['Air', 59, '180 GiB', '年'])
  assert.equal(findOffer(source, 'once', 59, 181), undefined)
  assert.equal(findOffer(source, 'once', 58.99, 180), undefined)
})

 test('Punyo keeps regular monthly price and one-time packs distinct', () => {
  const item = get('punyo')
  assert.equal(pickPlan(item, 'monthly', 12, 150), undefined)
  assert.equal(pickPlan(item, 'monthly', 15, 150).price, 15)
  assert.equal(pickPlan(item, 'monthly', 25, 300).price, 25)
  assert.equal(pickPlan(item, 'once', 20, 100).price, 20)
  assert.equal(pickPlan(item, 'once', 168, 1000).price, 168)
})
