import data from './airport-quotes.json'
import reviewData from './airport-review-prices.json'
import type { AirportRecord, AirportPlan, AirportBoolean } from './airports'
import { pickPlan } from './airport-picker'

// Dated observations belong to this article. Never overwrite the source reviews
// or combine archived tiers and newly observed tiers in one offer list.
type Cycle = 'monthly' | 'once' | 'quarter' | 'year' | 'trial' | 'unclear'
  | 'halfYear' | 'twoYear' | 'threeYear' | 'daily30' | 'daily90' | 'daily365'
  | 'yearPack' | 'twoYearPack' | 'threeYearPack' | 'days90' | 'days365' | 'single' | 'starting' | 'onceAnnualReset'
type Quote = [Cycle, number, number, 'GB' | 'GiB' | 'TB' | 'TiB', string]
type RecordSet = { date: string, note: string, offers: Quote[], reset?: string, valid30?: string[], nonExpiring?: 'unknown' | boolean, disabled?: boolean }
const sets = data as unknown as Partial<Record<string, RecordSet>>
// Group one-off purchases together, retaining any annual allowance reset.
// Fixed-term pools (yearPack, days90, days365) and trials are separate.
function isOneTime(kind: Cycle) {
  return kind === 'once' || kind === 'single' || kind === 'onceAnnualReset'
}

const cycles: Record<Cycle, string> = {
  monthly: '月付', year: '年付', quarter: '季付', trial: '试用', once: '一次付清', unclear: '月付',
  halfYear: '半年付', twoYear: '两年付', threeYear: '三年付', daily30: '30 天', daily90: '90 天', daily365: '365 天',
  yearPack: '年包', twoYearPack: '两年付', threeYearPack: '三年付', days90: '90 天', days365: '365 天', single: '一次性', onceAnnualReset: '一次付费', starting: '付款周期待核',
}
const term: Partial<Record<Cycle, string>> = {
  year: '/年', yearPack: '/年', twoYearPack: '/两年', threeYearPack: '/三年', quarter: '/季', halfYear: '/半年', twoYear: '/两年', threeYear: '/三年', unclear: '/月', starting: '起',
  daily30: '/30天', daily90: '/90天', daily365: '/365天',
}
const allowancePeriod: Partial<Record<Cycle, string>> = {
  onceAnnualReset: '年', yearPack: '年', twoYearPack: '年', threeYearPack: '年', days90: '90天', days365: '365天', daily30: '天', daily90: '天', daily365: '天',
}
const features: Partial<Record<Cycle, string>> = {
  onceAnnualReset: '每年重置，有效期未注明',
  trial: '试用价，未参与比价', unclear: '重置时间未注明', single: '有效期未注明', starting: '仅标起价',
  yearPack: '全年共用', twoYearPack: '每年重置', threeYearPack: '每年重置', days90: '90 天共用', days365: '365 天共用',
}
// The date is the article edition, never a checkout observation. For providers
// with an existing plan table the archive only corrects its summary and flags.
type Review = {
  source: string
  date: string
  summary: string
  note: string
  rows?: [name: string, price: string, traffic: string, cycle: string, detail: string][]
  nonExpiring?: AirportBoolean
  universal?: AirportBoolean
}
const reviews = reviewData as unknown as Partial<Record<string, Review>>

function reviewedListing(item: AirportRecord, review: Review): AirportRecord {
  const plans = review.rows?.map(([name, priceText, traffic, billingCycle, detail]): AirportPlan => ({
    name, priceText, traffic, billingCycle, features: [detail], text: name + ' ' + billingCycle,
  })) ?? item.plans
  return { ...item, plans, minPlanText: review.summary, historicalPlansAsOf: review.date,
    description: review.note, hasOneTimePackage: review.nonExpiring ?? item.hasOneTimePackage,
    universalSubscription: review.universal ?? item.universalSubscription }
}

function describe(offer: Quote, info: RecordSet) {
  const [kind, price, amount, unit, name] = offer
  const pack = isOneTime(kind)
  const days = info.reset === '30天' || !!info.valid30?.includes(name)
  const period = allowancePeriod[kind] ?? (pack || kind === 'trial' || kind === 'unclear' ? '' : days ? '30天' : '月')
  const traffic = amount + unit + (period ? '/' + period : '')
  const amountText = price + '元' + (term[kind] ?? '')
  const label = kind === 'onceAnnualReset' ? ' 不限时，每年重置' : pack ? ' 不限时' : kind === 'unclear' ? ' 周期待核' : ''
  return { pack, traffic, amountText, days, period, summary: amountText + ' ' + traffic + label }
}

export function quoteDate(item: AirportRecord): string | undefined {
  const info = sets[item.id]
  return info?.offers.length && !info.disabled && !item.officialEntryPending && !item.promotionReplacement ? info.date : undefined
}

export function listing(item: AirportRecord): AirportRecord {
  if (item.promotionReplacement) return item
  const info = sets[item.id]
  if (!info || item.officialEntryPending) {
    const review = reviews[item.id]
    return review ? reviewedListing(item, review) : item
  }
  if (info.disabled || !info.offers.length)
    return { ...item, minPlanText: '套餐待核', description: info.note, plans: [], hasOneTimePackage: 'unknown' }
  const plans = info.offers.map((offer): AirportPlan => {
    const [kind, price, , , name] = offer
    const { pack, traffic, amountText, days } = describe(offer, info)
    const cycle = days && kind === 'monthly' ? '30 天' : cycles[kind]
    const detail = allowancePeriod[kind] === '天' ? '每天凌晨重置' : features[kind] ?? (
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
    name: item.id === 'runway' ? 'Runway（拼好连）' : item.name,
    minPlanText: describe(info.offers[0], info).summary,
    hasOneTimePackage: plans.some(p => p.oneTime)
      || (info.nonExpiring ?? (item.hasOneTimePackage === false ? false : 'unknown')) }
}

// Use advertised units and nominal quota tiers, preserving GiB in the UI.
// The threshold for a 1 TB pack is 1000 GB. A 1 TiB pack is 1024 GiB.
export function findOffer(item: AirportRecord, mode: 'monthly' | 'once', budget: number, min: number) {
  const info = sets[item.id]
  if (item.officialEntryPending || (mode !== 'monthly' && mode !== 'once')) return
  if (!info) {
    if (reviews[item.id]) return
    const match = pickPlan(item, mode, budget, min)
    return match && { ...match, amount: match.traffic + ' GB', period: mode === 'once' ? '' : '月' }
  }
  if (info.disabled || ![budget, min].every(n => Number.isFinite(n) && n >= 0) || item.promotionReplacement) return
  let best: { price: number, title: string, amount: string, traffic: number, period: string } | undefined
  for (const offer of info.offers) {
    const [kind, price, quantity, unit, title] = offer
    if (mode === 'once' ? !isOneTime(kind) : kind !== 'monthly') continue
    const traffic = quantity * (unit === 'TiB' ? 1024 : unit === 'TB' ? 1000 : 1)
    if (!(price > 0 && traffic > 0) || (budget && price > budget) || traffic < min) continue
    if (!best || price < best.price || (price === best.price && traffic > best.traffic))
      best = { price, traffic, title, amount: quantity + ' ' + unit, period: describe(offer, info).period }
  }
  return best
}
