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
  assert.equal(all.length, 71)
  for (const id of ['xsus', 'danke', 'superbiu', '迅达', '网际快车', '梦想云', '二猫云', '快狸', 'sogo云', '唯兔云', '无忧链接', '大哥云']) {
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
const { listing, quoteDate, findOffer } = load('airport-listing', 'listing, quoteDate, findOffer', { data: rawData, pickPlan })

test('dated price snapshots belong to the comparison page and leave historical reviews intact', () => {
  const snapshot = JSON.stringify(all)
  const displayed = all.map(listing)
  const verified = displayed.filter(quoteDate)
  const expected = Object.entries(rawData).filter(([, q]) => !q.disabled && q.offers.length)
  assert.deepEqual(Array.from(verified, v => v.id).sort(), expected.map(([id]) => id).sort())
  assert.equal(verified.reduce((s, i) => s + i.plans.length, 0), expected.reduce((s, [, q]) => s + q.offers.length, 0))
  assert.equal(listing(get('xsus')).minPlanText, '12元 168GB/月')
  assert.equal(listing(get('大哥云')).minPlanText, '19.9元 100GB/月')
  assert.equal(listing(get('网际快车')).minPlanText, '24元 100GB 不限时')
  assert.equal(listing(get('灯塔cloud')).minPlanText, '69.99元/季 80GB/30天')
  assert.equal(listing(get('ssone')).officialHref, get('ssone').officialHref)
  assert.equal(quoteDate(get('ssone')), undefined)
  for (const provider of verified) {
    assert.equal(provider.historicalPlansAsOf, undefined)
    assert.equal(quoteDate(provider), rawData[provider.id].date)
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
  assert.equal(findOffer(get('随便云'), 'monthly', 50, 10), undefined)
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
  const biu = listing(get('superbiu'))
  assert.equal(biu.plans.find(p => p.price === 178).traffic, '240GB/年')
  assert.equal(biu.plans.find(p => p.price === 178).priceText, '178元/年')
  assert.equal(biu.plans.find(p => p.price === 54).traffic, '30GB/月')
  assert.equal(findOffer(get('superbiu'), 'monthly', 25, 0), undefined)
  assert.equal(findOffer(get('superbiu'), 'once', 0, 0), undefined)
  assert.equal(findOffer(get('山水云'), 'once', 30, 100), undefined)
  assert.equal(findOffer(get('锦云'), 'once', 99, 100).price, 99)
  assert.equal(findOffer(get('miaomiaoyun'), 'once', 0, 0), undefined)
  assert.equal(findOffer(get('掌中世界'), 'once', 0, 0), undefined)
  assert.equal(findOffer(get('影子云'), 'monthly', 0, 0), undefined)
  assert.equal(findOffer(get('影子云'), 'once', 118, 188).price, 118)
  assert.equal(findOffer(get('加速啦'), 'monthly', 20, 500).period, '30天')
  assert.equal(findOffer(get('加速啦'), 'monthly', 30, 600), undefined)
  assert.equal(findOffer(get('纵云梯'), 'monthly', 29, 10), undefined)
  assert.equal(findOffer(get('阿达西'), 'monthly', 3, 11), undefined)
  assert.equal(findOffer(get('阿达西'), 'monthly', 3, 10).period, '30天')
  assert.equal(findOffer(get('runway'), 'monthly', 0, 0), undefined)
  assert.equal(listing(get('runway')).minPlanText, '品牌待核')
})
