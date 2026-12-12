<template>
  <LegacyStats v-if="legacy" />
  <section v-else class="traffic-report" :aria-label="tr('网站访问统计', 'Site traffic report')">
    <div class="report-controls" :aria-label="tr('时间范围', 'Date range')">
      <div class="presets">
        <button v-for="[key, label] in periods" :key="key" type="button"
          :aria-pressed="period === key" @click="loadPeriod(key)">{{ label }}</button>
        <button type="button" :aria-pressed="custom" @click="custom = !custom">{{ tr('自选日期', 'Custom dates') }}</button>
      </div>
      <button type="button" class="quiet" :disabled="loading" @click="refresh">{{ tr('刷新', 'Refresh') }}</button>
    </div>
    <form v-if="custom" class="date-form" @submit.prevent="applyDates">
      <label>{{ tr('从', 'From') }} <input v-model="from" type="date" required :max="yesterday"></label>
      <label>{{ tr('到', 'Through') }} <input v-model="through" type="date" required :min="from" :max="yesterday"></label>
      <button type="submit">{{ tr('查看', 'Apply') }}</button>
    </form>
    <p v-if="loading" class="note" role="status">{{ tr('正在读取统计…', 'Loading the report…') }}</p>
    <p v-if="error" class="note report-error" role="alert">{{ error }}</p>
    <template v-if="data">
      <div class="report-panel summary">
        <div>
          <p class="note">{{ tr('去重浏览量', 'Deduplicated page views') }}</p>
          <div class="summary-total">{{ number(data.total) }}</div>
        </div>
        <div class="summary-context">
          <div v-if="data.previousPeriod">{{ comparison }}<br><small>{{ tr('前一等长时段', 'Previous equal-length period') }}：{{ number(data.previousPeriod.total) }}</small></div>
          <small>{{ rangeLabel }} · {{ tr('北京时间', 'Beijing time') }}</small>
        </div>
      </div>

      <section class="report-panel" aria-labelledby="traffic-trend-title">
        <div class="panel-header">
          <h2 id="traffic-trend-title">{{ tr('浏览趋势', 'Page-view trend') }}</h2>
          <span v-if="data.previousPeriod" class="note">{{ tr('实线：本期 · 虚线：上期', 'Solid: current · dashed: previous') }}</span>
        </div>
        <p v-if="data.total === 0 && !data.previousPeriod?.total" class="note">{{ tr('这个时段没有浏览记录。', 'No views in this period.') }}</p>
        <div v-else class="trend-wrap" aria-hidden="true">
          <div class="trend-axis"><span>{{ number(ceiling) }}</span><span>0</span></div>
          <div class="trend">
            <svg viewBox="0 0 720 176" preserveAspectRatio="none">
              <path class="trend-grid" d="M0 8 H720 M0 88 H720 M0 168 H720" />
              <path v-if="data.previousPeriod" class="trend-previous" :d="path(data.previousPeriod.timeSeries)" />
              <path class="trend-current" :d="path(data.timeSeries)" />
            </svg>
            <div class="trend-dates"><span>{{ data.timeSeries[0]?.label }}</span><span>{{ data.timeSeries.at(-1)?.label }}</span></div>
          </div>
        </div>
        <details class="trend-details">
          <summary>{{ tr('查看趋势明细', 'View trend values') }}</summary>
          <div class="table-scroll"><table>
            <thead><tr><th>{{ tr('本期时间', 'Current time') }}</th><th>{{ tr('浏览量', 'Views') }}</th>
              <template v-if="data.previousPeriod"><th>{{ tr('上期时间', 'Previous time') }}</th><th>{{ tr('浏览量', 'Views') }}</th></template>
            </tr></thead>
            <tbody><tr v-for="(point, idx) in data.timeSeries" :key="point.label">
              <td>{{ point.label }}</td><td>{{ number(point.count) }}</td>
              <template v-if="data.previousPeriod"><td>{{ data.previousPeriod.timeSeries[idx]?.label }}</td>
                <td>{{ number(data.previousPeriod.timeSeries[idx]?.count) }}</td></template>
            </tr></tbody>
          </table></div>
        </details>
      </section>

      <div class="ranking-grid">
        <section class="report-panel" aria-labelledby="top-pages-title">
          <div class="panel-header">
            <h2 id="top-pages-title">{{ tr('热门页面', 'Top pages') }}</h2>
            <span class="note">{{ tr('前 8', 'Top 8') }}</span>
          </div>
          <ul v-if="topPages.length" class="rank-list">
            <li v-for="row in topPages" :key="row.path">
              <a v-if="isLocalPath(row.path)" :href="row.path" :title="row.path">{{ pageTitle(row.path) }}</a>
              <span v-else>{{ row.path }}</span><strong>{{ number(row.count) }}</strong>
            </li>
          </ul>
          <p v-else class="note">{{ tr('暂无记录。', 'No records.') }}</p>
        </section>
        <section class="report-panel" aria-labelledby="sources-title">
          <div class="panel-header">
            <h2 id="sources-title">{{ tr('流量来源', 'Traffic sources') }}</h2>
            <span class="note">{{ tr('按域名合并', 'Grouped by domain') }}</span>
          </div>
          <ul class="rank-list">
            <li v-for="row in visibleSources" :key="row.name"><span>{{ row.name }}</span><strong>{{ number(row.count) }}</strong></li>
            <li><span>{{ tr('站内跳转', 'Internal') }}</span><strong>{{ number(data.sources.internal) }}</strong></li>
            <li><span>{{ tr('无来源信息', 'No referrer available') }}</span><strong>{{ number(data.sources.unknown) }}</strong></li>
          </ul>
        </section>
      </div>

      <details class="report-panel extra">
        <summary>{{ tr('更多：地区、浏览器与统计口径', 'More: regions, browsers and methodology') }}</summary>
        <div class="ranking-grid extra-grid">
          <div><h3>{{ tr('地区', 'Regions') }}</h3><ul class="rank-list">
            <li v-for="row in data.countries.slice(0, 8)" :key="row.country"><span>{{ countryName(row.country) }}</span><strong>{{ number(row.count) }}</strong></li>
          </ul></div>
          <div><h3>{{ tr('浏览器', 'Browsers') }}</h3><ul class="rank-list">
            <li v-for="row in data.uas.slice(0, 8)" :key="row.ua_group"><span>{{ row.ua_group }}</span><strong>{{ number(row.count) }}</strong></li>
          </ul></div>
        </div>
        <p class="note">{{ tr('同一 IP 在 10 分钟内重复打开同一页面通常只记一次；不能当作独立访客数。无来源信息不一定是直接访问。', 'Repeat opens of the same page from one IP within 10 minutes are generally counted once. These are not unique visitors. Missing referrer information does not necessarily mean a direct visit.') }}</p>
        <p class="note">{{ tr('报表生成时间', 'Report generated') }}：{{ lastUpdated }}</p>
      </details>
    </template>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { usePageLang } from 'vuepress/client'
import { pageMap } from '@stats/page-map'

const LegacyStats = defineAsyncComponent(() => import('./StatsPage.vue'))
const usePageLanguage = usePageLang()
const en = computed(() => /^en/i.test(usePageLanguage.value))
const tr = (zh, english) => en.value ? english : zh
const periods = computed(() => [
  ['24h', tr('最近 24 个整点小时', 'Last 24 complete hours')],
  ['7d', tr('近 7 天', 'Last 7 days')],
  ['30d', tr('近 30 天', 'Last 30 days')],
  ['1y', tr('近 1 年', 'Last year')],
])
const period = ref('7d')
const custom = ref(false)
const from = ref('')
const through = ref('')
const legacy = ref(false)
const data = shallowRef(null)
const loading = ref(true)
const error = ref('')
const day = 86400000
const offset = 8 * 3600000
const yesterday = computed(() => new Date(Date.now() + offset - day).toISOString().slice(0, 10))
let active
let query = 'period=7d'
const number = n => new Intl.NumberFormat(en.value ? 'en-US' : 'zh-CN').format(n ?? 0)
const date = ms => new Date(ms + offset).toISOString().slice(0, 10)
const rangeLabel = computed(() => {
  const { start, end } = data.value.range
  if (data.value.period !== '24h') return `${date(start)} ～ ${date(end - 1)}`
  const hourly = ms => new Date(ms + offset).toISOString().slice(0, 16).replace('T', ' ')
  return `${hourly(start)} ～ ${hourly(end)}`
})
const comparison = computed(() => {
  const previous = data.value?.previousPeriod
  if (!previous) return ''
  if (previous.change === 0) return tr('与上期持平', 'No change')
  if (previous.changePercent == null) return tr('上期没有记录', 'No views in the previous period')
  return `${previous.change > 0 ? '+' : '−'}${new Intl.NumberFormat(en.value ? 'en-US' : 'zh-CN', { maximumFractionDigits: 1 }).format(Math.abs(previous.changePercent))}%`
})
const lastUpdated = computed(() => new Intl.DateTimeFormat(en.value ? 'en-US' : 'zh-CN', {
  timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short'
}).format(data.value.meta.generatedAt))
const ceiling = computed(() => Math.max(1, ...data.value.timeSeries.map(x => x.count),
  ...(data.value.previousPeriod?.timeSeries || []).map(x => x.count)))
const path = points => points.map((point, idx) => {
  const x = points.length === 1 ? 360 : idx * 720 / (points.length - 1)
  return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(168 - point.count / ceiling.value * 160).toFixed(1)}`
}).join(' ')
const isLocalPath = route => typeof route === 'string' && /^\/(?![\/\\])/.test(route) && !/[\\\u0000-\u001f]/.test(route)
const topPages = computed(() => data.value.pages.slice(0, 8))
const pageTitle = route => {
  let clean = route
  try { clean = decodeURI(route) } catch {}
  const localized = en.value && !route.startsWith('/en/') ? pageMap['/en' + clean] : null
  const title = localized || pageMap[clean]
  return en.value && /[\u3400-\u9fff]/u.test(title || '') ? clean : title || clean
}
const visibleSources = computed(() => {
  const { external, otherExternal } = data.value.sources
  const tail = otherExternal + external.slice(8).reduce((sum, item) => sum + item.count, 0)
  return [...external.slice(0, 8), ...(tail ? [{ name: tr('其他外部来源', 'Other external sources'), count: tail }] : [])]
})
const countryName = code => {
  try { return code === 'XX' ? tr('未知', 'Unknown') : new Intl.DisplayNames([usePageLanguage.value], { type: 'region' }).of(code) }
  catch { return code }
}

async function request() {
  active?.abort()
  const controller = new AbortController()
  active = controller
  data.value = null
  loading.value = true
  error.value = ''
  const timeout = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch(`/stats/api?view=dashboard&${query}`, {
      credentials: 'same-origin', headers: { Accept: 'application/json' }, redirect: 'manual', signal: controller.signal,
    })
    if (active !== controller) return
    if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400) || response.status === 401 || response.status === 403) {
      error.value = tr('登录已失效，请重新打开统计页登录。', 'Sign-in has expired. Reopen the report to sign in.')
      return
    }
    if (!response.ok) throw new Error('Report unavailable')
    const result = await response.json()
    if (active !== controller) return
    // During separate Worker and Pages releases, never interpret legacy UTC
    // aggregates as Beijing data. Continue to offer the legacy report.
    if (!result.meta?.granularity && Array.isArray(result.timeSeries) && result.range) {
      legacy.value = true
      return
    }
    if (result.meta?.timeZone !== 'Asia/Shanghai' || !['hour', 'day', 'month'].includes(result.meta?.granularity)
      || !result.sources || !result.range || !Array.isArray(result.timeSeries)) throw new Error('Invalid report')
    data.value = result
  } catch {
    if (active === controller) error.value = tr('暂时无法读取统计，请刷新重试。', 'The report could not be loaded. Please retry.')
  } finally {
    clearTimeout(timeout)
    if (active === controller) loading.value = false
  }
}
function loadPeriod(key) {
  period.value = key
  custom.value = false
  query = 'period=' + key
  return request()
}
function applyDates() {
  if (!from.value || !through.value || from.value > through.value || through.value > yesterday.value
    || Date.parse(through.value) - Date.parse(from.value) >= 366 * day) {
    error.value = tr('请选择不超过 366 天的已完成日期。', 'Choose up to 366 completed calendar days.')
    return
  }
  period.value = ''
  query = new URLSearchParams({ from: from.value, through: through.value }).toString()
  return request()
}
const refresh = () => request()
onMounted(request)
onBeforeUnmount(() => { const controller = active; active = null; controller?.abort() })
</script>

<style scoped>
.traffic-report { display: grid; gap: 16px; margin-block: 1rem 3rem; }
.report-controls, .presets, .date-form, .panel-header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.report-controls, .panel-header { justify-content: space-between; }
.traffic-report button, .traffic-report input { border: 1px solid var(--vp-c-divider); border-radius: 7px; padding: 6px 10px; font: inherit; color: var(--vp-c-text-1); background: var(--vp-c-bg); }
.traffic-report button { cursor: pointer; }
.traffic-report button[aria-pressed="true"] { color: var(--vp-c-brand-1); border-color: currentColor; font-weight: 650; }
.traffic-report button:focus-visible, .traffic-report summary:focus-visible, .traffic-report a:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.date-form label { display: flex; align-items: center; gap: 5px; }
.report-panel { min-width: 0; border: 1px solid var(--vp-c-divider); border-radius: 12px; padding: 16px; }
.traffic-report :is(h2,h3,p) { margin: 0; }
.traffic-report h2 { font-weight: 650; font-size: 1.06rem; border: 0; padding: 0; }
.traffic-report h3 { font-size: 0.95rem; }
.traffic-report .note, .summary-context small { font-size: 0.85rem; color: var(--vp-c-text-2); }
.traffic-report .report-error { color: var(--vp-c-danger-1, #a63b3b); }
.summary { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
.summary-total { font-size: clamp(2rem, 6vw, 3.3rem); line-height: 1.25; font-weight: 700; font-variant-numeric: tabular-nums; }
.summary-context { display: grid; gap: 5px; }
.ranking-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px; }
.rank-list { list-style: none; margin: 8px 0 0; padding: 0; }
.rank-list li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--vp-c-divider); overflow-wrap: anywhere; }
.rank-list li:last-child { border: 0; }
.rank-list strong { flex: none; font-variant-numeric: tabular-nums; }
.trend-wrap { display: flex; margin-top: 12px; gap: 8px; }
.trend { flex: 1; min-width: 0; }
.trend svg { width: 100%; height: clamp(110px, 22vw, 176px); }
.trend svg path { fill: none; vector-effect: non-scaling-stroke; }
.trend-grid { stroke: var(--vp-c-divider); }
.trend-current { stroke: var(--vp-c-brand-1); stroke-width: 2.5; }
.trend-previous { stroke: var(--vp-c-text-2); stroke-width: 1.4; stroke-dasharray: 5 5; }
.trend-axis { display: flex; flex-direction: column; justify-content: space-between; padding: 0 0 24px; font-size: 0.75rem; }
.trend-dates { display: flex; justify-content: space-between; gap: 12px; font-size: 0.75rem; }
.trend-details { margin-top: 10px; font-size: 0.85rem; }
.extra summary, .trend-details summary { cursor: pointer; }
.table-scroll { overflow: auto; max-height: 18rem; }
.table-scroll table { width: max-content; min-width: 100%; }
.extra-grid { margin-block: 12px; }
@media (max-width: 660px) {
  .ranking-grid { grid-template-columns: minmax(0,1fr); }
  .report-panel { padding: 12px; }
  .summary { align-items: flex-start; flex-direction: column; }
  .report-controls button { font-size: 0.83rem; }
}
</style>
