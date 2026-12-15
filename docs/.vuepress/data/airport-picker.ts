import type { AirportPlan, AirportRecord } from './airports'
import { monthlyCny, trafficGb } from './connection-selector'

type Mode = 'monthly' | 'once'
type Match = { price: number, traffic: number, title: string }

// A bare CNY amount is meaningful only if the record explicitly marks a one-off pack.
function onceCny(plan: AirportPlan): number | undefined {
  if (!plan.oneTime || (plan.currency && plan.currency !== 'CNY')) return
  const terms = [plan.name, plan.type, plan.billingCycle, plan.period, plan.text].join(' ')
  if (/周期订阅|月付|每月|包月|按月|季付|年付|年包|\/\s*[月季年]|\d+\s*(?:天|个月|年)|重置包/.test(terms)) return
  const match = plan.priceText?.trim().match(/^(?:[¥￥]\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*元)(?:\s*\/\s*(?:次|一次性))?$/)
  return match ? Number(match[1] ?? match[2]) : undefined
}

// Some reviews put independent purchase cycles side by side. Only accept a
// standalone monthly quote followed by explicit totals for the longer cycles.
function listedMonthlyCny(plan: AirportPlan): number | undefined {
  const [first, ...others] = (plan.priceText ?? '').split('；')
  if (others.some(part => !/^¥\d+(?:\.\d+)?\/(?:季|半年|年|两年|三年)$/.test(part))) return
  const priceText = first.trim().replace(/\/\s*(?:月付|每月)$/, '/月')
  const features = plan.features?.filter(term =>
    !/^(?:季|半年|年|两年|三年)付：¥\d+(?:\.\d+)?\/(?:季|半年|年|两年|三年)$/.test(term)
    && !/^备注：月付(?:、(?:季度|半年|一年|两年|三年))+$/.test(term),
  )
  const text = others.length && plan.priceText ? plan.text.replace(plan.priceText, first) : plan.text
  return monthlyCny({ ...plan, text, priceText, features })
}

function quotaGb(plan: AirportPlan, mode: Mode): number | undefined {
  let traffic = plan.traffic?.trim()
  if (!traffic) return
  if (mode === 'once') {
    // A package total has no monthly reset. Strip only explicit no-expiry labels.
    traffic = traffic.replace(/^永久\s*/, '').replace(/(?:，不限时不过期|\/不限时|\s*\(不限时\))$/, '')
    if (traffic.includes('/')) return
  }
  else {
    if (!/^每月|\/\s*月$/.test(traffic)) return
    traffic = traffic.replace(/^每月\s*/, '')
  }
  // FlyBit and a few older reviews abbreviate GB as G.
  traffic = traffic.replace(/(\d)\s*G(?=\s*(?:\/|$))/i, '$1GB')
  return trafficGb({ ...plan, traffic })
}

// Keep every provider in the overview, but omit unresolved prices from matching.
// 迅达 has a source mismatch. 梦想云, 二猫云, sogo云 and 快狸 disagree on quota,
// price or billing cycle. 网际快车 labels its catalog as historical.
const pendingReview = new Set(['runway', '迅达', '梦想云', '二猫云', '快狸', '网际快车', 'sogo云', 'danke', 'uuone', '灯塔cloud', 'ssone'])

export function requiresReview(airport: AirportRecord): boolean {
  return pendingReview.has(airport.id) || !!airport.historicalPlansAsOf || !!airport.promotionReplacement
    || !airport.reviewHref?.startsWith('/') || /待核|待确认|待补|停止推广|历史|占位|暂无/.test(airport.minPlanText)
}

export function pickPlan(airport: AirportRecord, mode: Mode, budget: number, minGb: number): Match | undefined {
  if (mode !== 'monthly' && mode !== 'once') return
  if (!Number.isFinite(budget) || !Number.isFinite(minGb) || budget < 0 || minGb < 0) return
  if (requiresReview(airport) || !airport.plans?.length) return
  if (mode === 'once' && airport.hasOneTimePackage !== true) return

  let best: Match | undefined
  for (const plan of airport.plans) {
    if ((plan.oneTime === true) !== (mode === 'once')) continue
    const terms = [plan.name, plan.text, plan.billingCycle, plan.period, plan.type].join(' ')
    if (/年付|季付|包年|包季|\d+\s*个月/.test(terms)) continue
    if (/半年|季度|[一两三]年/.test([plan.period, plan.billingCycle].join(' '))) continue
    if (/历史|待核|待补|待确认|占位|下架|停售|售罄|未核实|折合|折算|月均|试用包|(?:^|\s)限时\s|限时版|福利版/.test(terms)) continue
    if (/历史价|待核实|原价|首单|首月|促销|优惠价|折后|券后|活动价|活动档|特价|\d\s*折/.test([terms, ...(plan.features ?? [])].join(' '))) continue
    const price = mode === 'once'
      ? onceCny(plan)
      : listedMonthlyCny(plan)
    if (!price || !Number.isFinite(price) || (budget > 0 && price > budget)) continue
    const traffic = quotaGb(plan, mode)
    if (!traffic || !Number.isFinite(traffic) || traffic < minGb) continue
    if (!best || price < best.price || (price === best.price && traffic > best.traffic))
      best = { price, traffic, title: plan.name?.trim() || plan.text }
  }
  return best
}
