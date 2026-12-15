import data from './airport-quotes.json'
import type { AirportRecord, AirportPlan } from './airports'
import { pickPlan } from './airport-picker'

// Dated observations belong to this article. Never overwrite the source reviews
// or combine archived tiers and newly observed tiers in one offer list.
type Cycle = 'monthly' | 'once' | 'quarter' | 'year' | 'trial' | 'unclear'
  | 'yearPack' | 'days90' | 'days365' | 'single' | 'starting'
type Quote = [Cycle, number, number, 'GB' | 'GiB' | 'TB' | 'TiB', string]
type RecordSet = { date: string, note: string, offers: Quote[], reset?: string, valid30?: string[], nonExpiring?: 'unknown' | boolean, disabled?: boolean }
const sets = data as unknown as Partial<Record<string, RecordSet>>
// Payment, expiry and allowance refresh are independent. A one-off payment
// for 365 days does not make the data non-expiring.
const cycles: Record<Cycle, string> = {
  monthly: '月付', year: '年付', quarter: '季付', trial: '试用', once: '一次付清', unclear: '月付',
  yearPack: '年包', days90: '90 天', days365: '365 天', single: '一次性', starting: '付款周期待核',
}
const term: Partial<Record<Cycle, string>> = { year: '/年', yearPack: '/年', quarter: '/季', unclear: '/月', starting: '起' }
const shared: Partial<Record<Cycle, string>> = { yearPack: '年', days90: '90天', days365: '365天' }
const features: Partial<Record<Cycle, string>> = {
  trial: '试用价，未参与比价', unclear: '重置时间未注明', single: '有效期未注明', starting: '仅标起价',
  yearPack: '全年共用', days90: '90 天共用', days365: '365 天共用',
}
const conflicts: Record<string, string> = {
  '迅达': '标价待核', '二猫云': '标价待核', '快狸': '年付折算待核', 'sogo云': '套餐待核',
  '一翻云': '流量周期待核', u1s1: '流量周期待核', twilight: '流量周期待核', ssone: '套餐待核',
}

function describe(offer: Quote, info: RecordSet) {
  const [kind, price, amount, unit, name] = offer
  const pack = kind === 'once' || kind === 'trial'
  const days = info.reset === '30天' || !!info.valid30?.includes(name)
  const period = shared[kind] ?? (days ? '30天' : '月')
  const traffic = amount + unit + (pack || kind === 'unclear' || kind === 'single' ? '' : '/' + period)
  const amountText = price + '元' + (term[kind] ?? '')
  return { pack, traffic, amountText, days,
    summary: amountText + ' ' + traffic + (pack ? ' 不限时' : kind === 'unclear' ? ' 周期待核' : '') }
}

export function quoteDate(item: AirportRecord): string | undefined {
  const info = sets[item.id]
  return info?.offers.length && !info.disabled && !item.promotionReplacement ? info.date : undefined
}

export function listing(item: AirportRecord): AirportRecord {
  const info = sets[item.id]
  if (!info) {
    if (item.id === 'runway')
      return { ...item, minPlanText: '品牌待核', hasOneTimePackage: 'unknown',
        description: '12 月 15 日打开原来的官网，页面显示的是「拼好连」。下表是 Runway 以前的记录，暂不参加比价。' }
    const note = conflicts[item.id]
    if (note && !item.promotionReplacement)
      return { ...item, minPlanText: note, description: '下表保留评测时的记录。' + note + '，下单前请看官网。' }
    return item
  }
  if (item.promotionReplacement) return item
  if (info.disabled || !info.offers.length)
    return { ...item, minPlanText: '套餐待核', description: info.note, plans: [], hasOneTimePackage: 'unknown' }
  const plans = info.offers.map((offer): AirportPlan => {
    const [kind, price, , , name] = offer
    const { pack, traffic, amountText, days } = describe(offer, info)
    const cycle = days && kind === 'monthly' ? '30 天' : cycles[kind]
    const detail = features[kind] ?? (
      item.id === 'xsus' && pack ? '重买会覆盖余量'
        : item.id === '梦想云' && price === 8.8 ? '限速 100 Mbps'
        : pack ? '用完为止'
        : name.startsWith('定制') ? '含 3 台设备，余量转下月'
        : item.id === '阿达西' ? (price === 3 ? '限速 50 Mbps' : '限速 200 Mbps')
        : days ? (info.reset ? '每 30 天重置' : '有效期 30 天') : '按月计算流量')
    return { name, price, priceText: kind === 'monthly' ? price + (days ? '元/30天' : '元/月') : amountText,
      currency: 'CNY', traffic, oneTime: pack, billingCycle: cycle,
      type: pack ? '不限时流量包' : undefined, features: [detail], text: name + ' ' + cycle }
  })
  return { ...item, plans, description: info.note, historicalPlansAsOf: undefined,
    minPlanText: describe(info.offers[0], info).summary,
    hasOneTimePackage: info.nonExpiring ?? (plans.some(p => p.oneTime) || item.hasOneTimePackage) }
}

// Use advertised units and nominal quota tiers, preserving GiB in the UI.
// The threshold for a 1 TB pack is 1000 GB. A 1 TiB pack is 1024 GiB.
export function findOffer(item: AirportRecord, mode: 'monthly' | 'once', budget: number, min: number) {
  const info = sets[item.id]
  if (mode !== 'monthly' && mode !== 'once') return
  if (!info) {
    const match = pickPlan(item, mode, budget, min)
    return match && { ...match, amount: match.traffic + ' GB', period: '月' }
  }
  if (info.disabled || ![budget, min].every(n => Number.isFinite(n) && n >= 0) || item.promotionReplacement) return
  let best: { price: number, title: string, amount: string, traffic: number, period: string } | undefined
  for (const offer of info.offers) {
    const [kind, price, quantity, unit, title] = offer
    if (kind !== mode) continue
    const traffic = quantity * (unit === 'TiB' ? 1024 : unit === 'TB' ? 1000 : 1)
    if (!(price > 0 && traffic > 0) || (budget && price > budget) || traffic < min) continue
    if (!best || price < best.price || (price === best.price && traffic > best.traffic))
      best = { price, traffic, title, amount: quantity + ' ' + unit, period: describe(offer, info).days ? '30天' : '月' }
  }
  return best
}
