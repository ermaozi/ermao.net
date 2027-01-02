import { listing, quoteDate } from './airport-listing'
import type { AirportPlan, AirportRecord, AirportSource } from './airports'

const HAN_RE = /[\u3400-\u9fff]/u
const HAN_GLOBAL_RE = /[\u3400-\u9fff]/gu

const englishNames: Record<string, string> = {
  大佬云: 'Dalaoyun',
  Lumo: 'Lumo',
  xxyun: 'XXYUN',
  网际快车: 'Wangji Express',
  阿达西: 'Adaxi',
  大哥云: 'Dage Cloud',
  冲上云霄: 'Chongshang Yunxiao',
  隐形人: 'Invisible',
  跨界云: 'Kuajie Cloud',
  灵猫网络: 'Civet Network',
  秒秒云: 'Miaomiao Cloud',
  锦云: 'Jinyun',
  暮光加速: 'Twilight',
  智联网络: 'Zhilian Network',
  无忧链接: 'Wuyou Link',
  云图高速: 'Yuntu Airport',
  可信云: 'Kexin Cloud',
  梯子云: 'LadderCloud',
  影子云: 'Yingzi Cloud',
  山水云: 'Shanshui Cloud',
  龙猫云: 'Longmao Cloud',
  迅达: 'Xunda',
  星岛梦: 'Xingdao Meng',
  唯兔云: 'Weitu Cloud',
  灵动云: 'Lingdong Cloud',
  极连云: 'Jilian Cloud',
  闪狐云: 'Shanhu Cloud',
  光年梯: 'Guangnian Ti',
  梦想云: 'Dream Cloud',
  灯塔cloud: 'Lighthouse Cloud',
  百变小樱: 'Baibian Xiaoying',
  白羊星: 'Aries Star',
  sogo云: 'Sogo Cloud',
  光速云: 'Guangsu Cloud',
  全球云: 'Global Cloud',
  闪电鼠: 'Shandianshu',
  榴莲云: 'Liulian Cloud',
  神行加速: 'Shenxing',
  环球梯: 'Huanqiu Ti',
  GW云洞: 'GW Cloud Tunnel',
  纵云梯: 'Zongyun Ti',
  加速啦: 'Jiasu.la',
  '99吧': '99Bar',
  老头vpn: 'Laotou VPN',
  寰宇云: 'Huanyu Cloud',
  掌中世界: 'Zhangzhong Shijie',
  瞬云: 'Shunyun',
  二猫云: 'Ermao Cloud',
  一翻云: 'Yifan Cloud',
  速界: 'Sujie',
  快狸: 'Kuaili',
  边缘节点: 'Edge Node',
  好鸭云: 'Nice Duck Cloud',
  随便云: 'SuiBian Cloud',
  青云梯: 'Qingyun Ti',
  浪网: 'WaveNet',
  传送门: 'Portal',
  '梯子云（LadderCloud）': 'LadderCloud',
}

const englishTags: Record<string, string> = {
  不限时: 'One-time traffic',
  不限时流量包: 'One-time traffic',
  一次性套餐: 'One-time traffic',
  一次性订阅: 'One-time traffic',
  流量包: 'Traffic packs',
  大流量: 'High traffic',
  高流量: 'High traffic',
  低价: 'Budget',
  低门槛: 'Low entry cost',
  备用: 'Backup option',
  新站: 'New provider',
  四年运营: 'Four-year claim',
  海外团队: 'Overseas team',
  自有机房: 'Own data centers',
  自研客户端: 'Custom client',
  自研入口: 'Custom client',
  通用订阅: 'Universal subscription',
  万能订阅: 'Universal subscription',
  多设备: 'Multiple devices',
  不限设备: 'No advertised device limit',
  原生IP: 'Residential-style IP',
  原生: 'Residential-style IP',
  专线: 'Dedicated-line claim',
  三网: 'Three-carrier entry',
  全专线: 'Dedicated-line claim',
  周期套餐: 'Recurring plans',
  多档套餐: 'Multiple tiers',
  分层套餐: 'Multiple tiers',
  月付: 'Monthly plans',
  流量梯度: 'Traffic tiers',
  轻中度: 'Light to moderate use',
  小流量: 'Small traffic plans',
  免费试用: 'Trial claim',
  每日签到: 'Daily check-in',
  一倍流量: '1x traffic',
  '1 倍流量': '1x traffic',
  低倍率: 'Low multiplier',
  晚高峰: 'Evening peak',
  流媒体: 'Streaming',
  节点多: 'Many nodes',
  进阶: 'Advanced use',
  重度: 'Heavy use',
  新手: 'Beginner-oriented',
  自动恢复: 'Automatic recovery',
  住宅IP: 'Residential IP',
  '住宅 IP': 'Residential IP',
}

const phraseReplacements: Array<[string, string]> = [
  ['环球学生套餐', 'Huanqiu Ti Student'],
  ['环球轻享', 'Huanqiu Ti Light'],
  ['环球畅游', 'Huanqiu Ti Explore'],
  ['环球尊享', 'Huanqiu Ti Premium'],
  ['环球随行包', 'Huanqiu Ti Travel'],
  ['环球灵活包', 'Huanqiu Ti Flexible'],
  ['待客服确认', 'Confirm with support'],
  ['确认额度后再考虑年付', 'Confirm allowance before annual billing'],
  ['确认额度后按用量选择', 'Choose from usage after confirming allowance'],
  ['确认额度后作为备用流量', 'Backup data after confirming allowance'],
  ['同时使用设备', 'Simultaneous devices'],
  ['最多3台', 'Up to 3'],
  ['神行-年付特惠版', 'Shenxing annual special'],
  ['神行·尝鲜包', 'Shenxing Starter'],
  ['神行·基础包', 'Shenxing Basic'],
  ['神行·尊享包', 'Shenxing Premium'],
  ['已验证线路，接受长周期付款', 'Users who have checked the routes and accept longer billing periods'],
  ['/半年', '/6 months'],
  ['/两年', '/2 years'],
  ['/三年', '/3 years'],
  ['榴莲包·年付特惠版', 'Durian annual special'],
  ['轻享包', 'Light'],
  ['畅享包', 'Enjoy'],
  ['尊享包', 'Premium'],
  ['榴莲王', 'Durian King'],
  ['已确认线路适配、用量较少且接受年付的用户', 'Light users who have checked the routes and accept annual billing'],
  ['首次尝试、浏览资讯与轻度影音', 'First purchase, browsing and light video'],
  ['月用量接近或超过140GB的用户', 'Monthly usage approaching or exceeding 140 GB'],
  ['较频繁的视频观看与日常联网', 'More frequent video viewing and regular internet use'],
  ['已验证线路、有较大月度流量需求的用户', 'Higher monthly consumption after checking the routes'],
  ['已完成体验核验、能接受年付且全年用量较低的用户', 'Lower annual use after testing'],
  ['希望先按月观察、自行验证常用节点的用户', 'Monthly testing'],
  ['实际扣费流量超过 Plus 额度的用户', 'Usage above Plus'],
  ['已核清倍率和自身用量、需要较高额度的用户', 'Higher usage after checking multipliers'],
  ['/月', '/month'],
  ['Netflix/Disney保证', 'Netflix and Disney access advertised'],
  ['Netflix、Disney保证', 'Netflix and Disney access advertised'],
  ['Netflix、Disney+', 'Netflix and Disney+'],
  ['不限时间，用完为止', 'no stated expiry; usable until depleted'],
  ['不限时不过期', 'no stated expiry'],
  ['流量用完前不会过期', 'usable until traffic is depleted'],
  ['每月流量', 'monthly traffic'],
  ['每日流量', 'daily traffic'],
  ['同时在线', 'simultaneous devices'],
  ['带宽保证', 'bandwidth'],
  ['峰值带宽', 'peak bandwidth'],
  ['节点数量', 'nodes'],
  ['全球节点', 'global nodes'],
  ['不限设备', 'no advertised device limit'],
  ['限制设备', 'device limit'],
  ['小团体使用', 'small-group use'],
  ['个人使用', 'personal use'],
  ['家庭使用', 'household use'],
  ['企业/团队', 'business or team use'],
  ['企业／团队', 'business or team use'],
  ['长期备用', 'long-term backup'],
  ['主力轻度使用', 'light primary use'],
  ['日常使用', 'regular use'],
  ['轻度使用', 'light use'],
  ['中度用户', 'moderate use'],
  ['重度用户', 'heavy use'],
  ['高频用户', 'frequent use'],
  ['新手用户', 'beginners'],
  ['流媒体解锁', 'streaming access advertised'],
  ['全面解锁', 'broad access advertised'],
  ['基础解锁', 'basic access advertised'],
  ['专线服务', 'dedicated-line claim'],
  ['优先路由', 'priority routing claim'],
  ['超值优惠', 'discounted offer'],
  ['晚高峰不限速', 'no evening speed reduction advertised'],
  ['高峰满速', 'full peak-hour speed advertised'],
  ['全节点', 'all nodes'],
  ['独立公网IP', 'dedicated public IP'],
  ['独立带宽', 'dedicated bandwidth'],
  ['独立IP', 'dedicated IP'],
  ['原生IP', 'residential-style IP'],
  ['专属节点', 'dedicated node'],
  ['通用订阅', 'universal subscription'],
  ['自研客户端', 'custom client'],
  ['一次性订阅', 'one-time subscription'],
  ['一次性套餐', 'one-time plan'],
  ['不限时套餐', 'one-time plan'],
  ['不限时流量包', 'one-time traffic pack'],
  ['流量包', 'traffic pack'],
  ['周期订阅', 'recurring subscription'],
  ['年付体验包', 'annual trial plan'],
  ['年付轻量版', 'annual light plan'],
  ['基础体验版', 'Basic trial'],
  ['日常影音版', 'Everyday streaming'],
  ['入门流量包', 'Entry traffic pack'],
  ['优选套餐', 'Preferred plan'],
  ['至尊套餐', 'Premium plan'],
  ['包月套餐', 'Monthly plan'],
  ['包年套餐', 'Annual plan'],
  ['基础套餐', 'Basic plan'],
  ['进阶套餐', 'Advanced plan'],
  ['专业套餐', 'Professional plan'],
  ['极限套餐', 'Ultra plan'],
  ['轻量套餐', 'Lite plan'],
  ['标准套餐', 'Standard plan'],
  ['高级套餐', 'Premium plan'],
  ['企业套餐', 'Enterprise plan'],
  ['团队套餐', 'Team plan'],
  ['旗舰版', 'Flagship'],
  ['进阶版', 'Advanced'],
  ['专业版', 'Professional'],
  ['至尊版', 'Premium'],
  ['极速版', 'Speed'],
  ['超速版', 'Super Speed'],
  ['光速版', 'Light Speed'],
  ['跃迁版', 'Transition'],
  ['入门版', 'Entry'],
  ['定制线路', 'Custom line'],
  ['定制套餐', 'Custom plan'],
  ['永久不限时', 'One-time'],
  ['小流量包', 'Small traffic pack'],
  ['标准流量包', 'Standard traffic pack'],
  ['精英流量包', 'Elite traffic pack'],
  ['轻量版', 'Lite'],
  ['标准版', 'Standard'],
  ['高级版', 'Premium'],
  ['月付', 'monthly'],
  ['季付', 'quarterly'],
  ['季度', 'quarter'],
  ['半年付', 'six-month'],
  ['半年', 'six months'],
  ['年付', 'annual'],
  ['两年付', 'two-year'],
  ['两年', 'two years'],
  ['三年付', 'three-year'],
  ['三年', 'three years'],
  ['一次性', 'one-time'],
  ['每月', 'per month'],
  ['每天', 'per day'],
  ['每日', 'per day'],
  ['不限时', 'no stated expiry'],
  ['永久', 'no stated expiry'],
  ['用完为止', 'until depleted'],
  ['共', 'total '],
  ['适合', 'for '],
  ['说明', 'notes'],
  ['特点', 'features'],
  ['特色服务', 'services'],
  ['推荐', 'recommended'],
  ['套餐', 'plan'],
  ['流量', 'traffic'],
  ['设备', 'devices'],
  ['节点', 'nodes'],
  ['速率', 'speed'],
  ['带宽', 'bandwidth'],
  ['保证', 'advertised'],
  ['支持', 'supports'],
  ['提供', 'offers'],
  ['最高', 'up to'],
  ['轻度', 'light'],
  ['中度', 'moderate'],
  ['重度', 'heavy'],
  ['用户', 'users'],
  ['使用', 'use'],
  ['个人', 'personal'],
  ['家庭', 'household'],
  ['团队', 'team'],
  ['企业', 'business'],
]

const replacePhrases = (value: string) => {
  let result = value
  for (const [source, target] of phraseReplacements)
    result = result.split(source).join(target)
  return result
}

const cleanLocalizedText = (value: string) =>
  value
    .replace(HAN_GLOBAL_RE, '')
    .replace(/[（）]/g, match => match === '（' ? ' (' : ')')
    .replace(/[，、]/g, ', ')
    .replace(/；/g, '; ')
    .replace(/：/g, ': ')
    .replace(/。/g, '. ')
    .replace(/\s+([,;:.])/g, '$1')
    .replace(/([,;:])(?=\S)/g, '$1 ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:./-]+|[\s,;:/-]+$/g, '')
    .trim()

const genericEnglish = (value: string | undefined, fallback: string) => {
  if (!value) return fallback
  const translated = cleanLocalizedText(replacePhrases(value))
  return translated && !HAN_RE.test(translated) ? translated : fallback
}

export const localizeAirportName = (value: string) =>
  englishNames[value] ?? genericEnglish(value, 'Proxy service')

export const localizeAirportPrice = (value: string): string => {
  if (value === '额度待核实') return 'Quota unverified'
  if (value.startsWith('历史 ')) return `Historical ${localizeAirportPrice(value.slice(3))}`
  if (value === '现价待核实') return 'Price unverified'
  const translated = replacePhrases(value)
    .replace(/(\d+(?:\.\d+)?)\s*元(?=\d)/g, 'CNY $1 ')
    .replace(/(\d+(?:\.\d+)?)\s*元/g, 'CNY $1')
    .replace(/\/\s*月/g, '/month')
    .replace(/\/\s*年/g, '/year')
    .replace(/\/\s*季/g, '/quarter')
    .replace(/\/\s*30\s*天/g, '/30 days')
    .replace(/(\d+)\s*天/g, '$1 days')
    .replace(/(\d)\s*G\b/gi, '$1GB')

  return cleanLocalizedText(translated) || 'See current checkout page'
}

const localizeTraffic = (value: string | undefined) => {
  if (!value) return undefined
  if (value === '100G/150G记录冲突') return '100GB/150GB conflict; verify checkout'
  if (value === '365 GiB/年') return '365 GiB/year'
  if (value === '历史280G/月') return 'Historical 280GB/month'
  return genericEnglish(
    value
      .replace(/\bG\b/gi, 'GB')
      .replace(/(\d+)\s*天/g, '$1 days'),
    'See current traffic terms',
  )
}

const localizePlanName = (value: string | undefined, index: number) =>
  value === 'Lite 套餐（历史记录）' ? 'Lite (historical)' : genericEnglish(value, `Plan ${index + 1}`)

const localizePlanDetail = (value: string | undefined) =>
  value ? genericEnglish(value.replace(/(\d+)\s*天/g, '$1 days'), 'See the current plan terms') : undefined

export const localizeAirportPlan = (plan: AirportPlan, index: number): AirportPlan => {
  const name = localizePlanName(plan.name || plan.text, index)
  const priceText = plan.priceText ? localizeAirportPrice(plan.priceText) : undefined
  const traffic = localizeTraffic(plan.traffic)
  const billingCycle = localizePlanDetail(plan.billingCycle)
  const type = localizePlanDetail(plan.type)
  const audience = localizePlanDetail(plan.audience)
  const features = plan.features?.map(localizePlanDetail).filter((item): item is string => Boolean(item))

  return {
    ...plan,
    name,
    priceText,
    traffic,
    billingCycle,
    type,
    audience,
    features,
    text: [name, priceText, traffic].filter(Boolean).join(', '),
  }
}

const localizeTags = (tags: string[] | undefined) =>
  (tags ?? [])
    .map(tag => englishTags[tag] ?? genericEnglish(tag, ''))
    .filter(Boolean)

const comparisonOverrides = new Set(['阿达西', '网际快车', '冲上云霄'])

const comparisonPlanNames: Record<string, Record<string, string>> = {
  阿达西: { 烤馕饼: 'Baked flatbread', 烤包子: 'Baked bun', 烤羊排: 'Grilled lamb chops' },
  网际快车: { 标准套餐: 'Standard', 优选套餐: 'Select', 高级套餐: 'Advanced',
    大神套餐: 'Pro', 至尊套餐: 'Ultimate', 不限时试用包: 'One-time trial pack', 日享包: 'Daily allowance plan' },
  冲上云霄: { 基础套餐: 'Basic', 进阶套餐: 'Plus', 高级套餐: 'Advanced',
    基础季付: 'Basic quarterly', 进阶季付: 'Plus quarterly',
    轻量纯享: 'Light data pack', 进阶纯享: 'Plus data pack', 高级纯享: 'Advanced data pack' },
}
const comparisonFeature = (value: string) => {
  const speed = /^限速\s*(\d+)\s*Mbps$/.exec(value)
  if (speed) return `Speed capped at ${speed[1]} Mbps`
  return ({
    '每天凌晨重置': 'Resets daily at midnight',
    '每 30 天重置': 'Resets every 30 days',
    '有效期 30 天': 'Valid for 30 days',
    '用完为止': 'Valid until the data is used up',
    '试用价，未参与比价': 'Trial price; excluded from comparisons',
    '90天有效期，不限速': 'Valid for 90 days; no listed speed cap',
    '永不过期，不限速': 'No listed expiry or speed cap',
    '不限速': 'No listed speed cap',
  } as Record<string, string>)[value] ?? value
}
export const englishComparisonListing = (item: AirportRecord): AirportRecord | undefined => {
  if (!comparisonOverrides.has(item.id)) return
  const resolved = listing(item)
  return {
    ...resolved,
    plans: resolved.plans.map(plan => ({
      ...plan,
      name: comparisonPlanNames[item.id]?.[plan.name ?? ''] ?? plan.name,
      features: plan.features?.map(comparisonFeature),
    })),
  }
}

const englishDescription = (item: AirportSource | AirportRecord) => {
  if (item.id === 'runway') return 'Pinhaolian (formerly Runway) is subject to a high-risk alert dated January 2, 2027. This site cannot reach support or the operator. Historical plans only; do not buy or renew.'
  if (item.id === '迅达') return 'Xunda is subject to a high-risk alert dated January 2, 2027. This site cannot reach support or the operator, and an existing-account login failed. Historical plans only; do not buy or renew.'
  if (item.promotionReplacement) return `We no longer promote ${item.name}. Consider ${item.promotionReplacement} instead.`
  if (item.id === '无忧链接') return 'Wuyou Link supports universal subscriptions and mainstream clients. The table preserves screenshot discounts and earlier records from the August 4, 2026 article version. Check checkout for current plans, prices and one-time package availability.'
  if (item.id === '大哥云') return 'These plans are historical records from the 2026-02-24 article version. Check the checkout page for current plans and prices. For a first purchase, consider a monthly plan before committing to a longer term.'
  if (item.id === 'dalaoyun') return 'New listing without a sales rank. User-supplied images received on 5 November 2026 list CNY 15/month for 50 GB, CNY 96/year for 60 GB/month paid upfront, and CNY 268/200 GB or CNY 498/500 GB one-time packages. Universal subscriptions are reportedly unsupported. Routes, VLESS, service access and support are provider claims; archived images include zero speed and access failures. No independent tests or checkout verification.'
  if (item.id === 'xxyun') return 'Universal subscriptions are supported. User-supplied screenshots received on 23 November 2026 list CNY 9.99/100GB, 19.90/300GB and 39.90/1000GB monthly; CNY 66.66/500GB and 199/2888GB one-time totals. Monthly data resets on the order day without rollover; one-time data lasts until consumed. Check current availability, the final amount and terms on the order page. Import into a compatible client and verify your usual applications. Material read on 27 October listed new users 10% off with xxyun; current eligibility must be checked. BGP, streaming and AI support are provider descriptions.'
  if (item.id === 'lumo') return 'Submitted plans list Lite at CNY 119/year for 365 GiB/year and Plus from CNY 29/month for 150 GiB/month. Both route groups are included according to the provider. Basic is labelled 0.6×/1× with the policy timezone unconfirmed; supplied images label Premium 2.8×. Checkout and promotion terms remain unverified; the screenshots are not our independent tests.'
  if (item.id === 'ccyz') return 'Historical records list CNY 15/month, but the entry quota conflicts between 100GB and 150GB. The current allowance is unverified; use the actual quota and price on the official checkout page before buying.'
  if (item.id === 'superbiu') return 'SuperBiu has announced higher prices, lower traffic multipliers, CN2 entrances and AnyTLS. These are provider statements, not new independent tests. The 2026-02-24 article recorded CNY 11 for 50 GB monthly and one-time plans; the tables retain historical prices. Current prices and availability remain unverified.'
  if (item.id === '唯兔云') return 'Historical records list CNY 79.90 per year with 45 GB each month. The entry page showed only a route check on 2026-10-02; current prices, reset periods and service terms remain unverified. Test the provider’s route and access claims on your own network.'
  if (item.id === 'huanqiuti') return 'Recorded plans include CNY 22 for 120 GB per month, CNY 96 per year and two one-time data packs. Check the plan details for the packs’ validity. Contact support for a universal subscription link.'
  if (item.id === 'liulianyun') return 'Monthly plans start at CNY 24 for 140 GB, with a CNY 96 annual plan offering 60 GB each month. No-expiry plans are also supported; check their current allowances and conditions. The provider lists universal subscriptions and VLESS speed records from five regions. Code ll88 offers 30% off, once per account; confirm eligible plans, billing periods and expiry at checkout.'
  if (item.id === 'xsus') return 'The 2026 review records CNY 10 per month for 168 GB; the older article records CNY 8. The change date and any discount conditions are undocumented. Verify the current price and test the required nodes before purchase.'
  if (item.id === 'flybit') return 'Recorded plans start at CNY 15 per month for 128 GB, with non-expiring packages also listed. IEPL routes and streaming or ChatGPT access are provider claims. Archived tests lack complete timestamps and setup details, so verify current terms and test a small plan on your own network.'
  if (item.id === 'punyo') return 'Provider materials list a seven-day 30 GB trial, regular CNY 15/month for 150 GB (CNY 12 for the first month), universal subscriptions and non-expiring data packs.'
  if (item.id === 'cocoduck') return 'The public price list starts at CNY 17 for 100 GB each month. Annual payment does not change the monthly allowance.'
  if (item.id === '龙猫云') return 'The January 1, 2027 provider announcement raised the monthly 100 GB tier from CNY 15 to CNY 20. At 15% off, it would be CNY 17; checkout was not independently tested.'
  if (item.id === 'shenxing') return 'Historical October 2026 prices listed CNY 96/year for 60 GB each month and CNY 23/month for 120 GB. The January 1, 2027 announcement lists 20% off eligible new-user plans with sx0077, excluding the annual special. Current base prices and checkout eligibility remain unverified.'
  const name = localizeAirportName(item.name)
  const minimum = localizeAirportPrice(item.minPlanText)
  const subscription = item.universalSubscription === true
    ? 'A universal subscription is listed.'
    : item.universalSubscription === false
      ? 'A universal subscription is not listed as supported.'
      : 'Universal-subscription support is unconfirmed.'
  const oneTime = item.hasOneTimePackage === true
    ? 'A one-time traffic option is listed.'
    : item.hasOneTimePackage === false
      ? 'No one-time traffic option is listed.'
      : 'One-time traffic availability is unconfirmed.'

  return `${name} lists plans from ${minimum}. ${subscription} ${oneTime} Read the full review and verify the current checkout terms before purchase.`
}

export const localizeAirportSource = (item: AirportSource): AirportSource => ({
  ...item,
  name: localizeAirportName(item.name),
  description: englishDescription(item),
  minPlanText: item.promotionReplacement ? 'Promotion ended' : localizeAirportPrice(item.minPlanText),
  rankChangeLabel: item.rankChangeLabel === '新上' ? 'New' : item.rankChangeLabel,
  imageAlt: item.id === 'punyo' ? 'Punyo logo' : item.id === 'dalaoyun' ? 'Dalaoyun logo supplied by the submitter' : item.id === 'lumo' ? 'Lumo logo' : `${localizeAirportName(item.name)} review screenshot`,
  tags: localizeTags(item.id === 'huanqiuti'
    ? item.tags?.map(tag => tag === '一次性流量包' ? 'One-time data' : tag)
    : item.tags),
})

export const localizeResolvedAirportRecord = (item: AirportRecord): AirportRecord => ({
  ...item,
  name: localizeAirportName(item.name),
  description: englishDescription(item),
  minPlanText: item.promotionReplacement ? 'Promotion ended' : localizeAirportPrice(item.minPlanText),
  rankChangeLabel: item.rankChangeLabel === '新上' ? 'New' : item.rankChangeLabel,
  plans: item.plans.map((plan, index) => {
    if (item.id === 'punyo') {
      const names = ['Standard monthly', 'Standard quarterly', 'Standard annual', 'High data monthly', 'High data quarterly', 'High data annual', '100GB data pack', '300GB data pack', '500GB data pack', '1000GB data pack']
      const cycles = ['Monthly', 'Quarterly', 'Annual', 'Monthly', 'Quarterly', 'Annual']
      return localizeAirportPlan({ ...plan, name: names[index],
        priceText: plan.oneTime ? plan.priceText?.replace('/次', ' once') : plan.priceText,
        billingCycle: cycles[index] ?? 'One-time', type: plan.oneTime ? 'One-time data pack' : 'Recurring plan' }, index)
    }
    if (item.id === 'cocoduck') {
      const names: Record<string, string> = { 个人套餐: 'Personal', 精英套餐: 'Elite', 家庭套餐: 'Family' }
      return localizeAirportPlan({
        ...plan, name: names[plan.name ?? ''] ?? plan.name,
        traffic: plan.traffic?.replace('/月', ' / month'), features: ['Monthly data allowance'],
      }, index)
    }
    if (item.id === 'dalaoyun') {
      const names = ['Annual promotion', 'Fuyun Limited', 'Caiyun Benefits', 'Chuyun Advanced', 'Lingyun Basic', 'Yuyun Higher Tier', 'Xianyun Flexible', 'Youyun Long Use']
      const rules = [
        'CNY 96 upfront; refresh every 30 days from purchase',
        'Coupons excluded; exact reset date unconfirmed',
        'Exact reset date unconfirmed',
        'Reset every 30 days',
        'Reset every 30 days',
        'Reset every 30 days',
        'Total quota; no monthly reset; unused data retained until consumed',
        'Total quota; no monthly reset; unused data retained until consumed',
      ]
      return localizeAirportPlan({ ...plan, name: names[index],
        billingCycle: index === 0 ? 'Annual; CNY 96 upfront' : index < 6 ? 'Monthly' : 'One-time; no advertised expiry',
        features: [rules[index]],
      }, index)
    }
    if (item.id === 'huanqiuti' && plan.oneTime) {
      return localizeAirportPlan({
        ...plan,
        type: 'One-time data pack',
        billingCycle: 'See plan details for validity',
        audience: 'Backup data',
      }, index)
    }
    if (item.id !== 'xxyun') return localizeAirportPlan(plan, index)
    const names: Record<string, string> = {
      初级套餐: 'Entry plan', 中级套餐: 'Standard plan', 高级套餐: 'Premium plan',
      '500G 不限时': '500G one-time', '2888G 不限时': '2888G one-time',
    }
    return localizeAirportPlan({ ...plan, name: names[plan.name ?? ''] ?? plan.name,
      audience: plan.audience === '备用流量' ? 'Backup data' : plan.audience }, index)
  }),
})


export const localizeEnglishComparisonRecord = (item: AirportRecord): AirportRecord => {
  const resolved = englishComparisonListing(item)
  if (!resolved) return localizeAirportRecord(item)
  const localized = localizeResolvedAirportRecord(resolved)
  const recorded = quoteDate(resolved)
  const historical = !!resolved.historicalPlansAsOf
  const description = historical
    ? ('Archived review (' + resolved.historicalPlansAsOf + '). The cheaper trial was not a regular plan. Current prices and availability are unverified.')
    : recorded ? `Prices recorded on ${recorded}; check checkout for current availability. Trial offers are not used as entry prices.` : localized.description
  return { ...localized, description,
    minPlanText: historical ? `Historical: ${localized.minPlanText}` : localized.minPlanText }
}

export const localizeAirportRecord = (item: AirportRecord): AirportRecord =>
  localizeResolvedAirportRecord(item.id === 'cocoduck' ? listing(item) : item)
