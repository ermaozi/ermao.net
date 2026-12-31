<script setup lang="ts">
import { computed, ref } from 'vue'
import { isDeferredAirport, type AirportRecord, type AirportBoolean } from '../data/airports'
import { listing, findOffer, quoteDate } from '../data/airport-listing'

type Billing = 'all' | 'monthly' | 'once'
const props = defineProps<{ airports: AirportRecord[] }>()
const search = ref('')
const billing = ref<Billing>('all')
const budget = ref(0)
const quota = ref(0)
const universal = ref(false)
const checked = ref(false)
const catalog = computed(() => props.airports.map(listing))
const byPrice = ref(false)
const selected = ref<string[]>([])
const panel = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const modes = [
  { key: 'all', text: '全部' }, { key: 'monthly', text: '月付' }, { key: 'once', text: '不限时' },
] as const
const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '')
const bool = (v: AirportBoolean) => v === true ? '支持' : v === false ? '不支持' : '未知'
const active = computed(() => !!(search.value || billing.value !== 'all' || universal.value || checked.value))
const column = computed(() => billing.value === 'once' ? '不限时包' : billing.value === 'monthly' ? '月付套餐' : '入门套餐')
function allowance(offer: ReturnType<typeof findOffer>, mode: Billing) {
  if (!offer) return '暂无可比记录'
  if (mode === 'monthly') return offer.amount + '/' + offer.period
  return offer.amount + (offer.period === '年' ? ' 每年重置' : ' 总量')
}
const offers = computed(() => catalog.value.map((item, i) => {
  const match = billing.value === 'all' ? undefined : findOffer(props.airports[i], billing.value, budget.value, quota.value)
  const raw = item.minPlanText
  const price = raw.match(/^([\d.]+\s*元(?:起|\/(?:月|年|季|半年|30天))?)/)?.[1]
  return {
    item, index: i + 1, match,
    price: match ? match.price + '元' : price,
    data: match ? allowance(match, billing.value) : raw.slice(price?.length || 0).trim().replace(/^(\d+(?:\.\d+)?)([GT]i?B?)/i, '$1 $2'),
  }
}))
const rows = computed(() => {
  const term = norm(search.value)
  const list = offers.value.filter(({ item, match }) => {
    if (checked.value && !quoteDate(item)) return false
    if (term && !norm(item.name).includes(term) && !norm(item.id).includes(term)) return false
    if (universal.value && (item.universalSubscription !== true || item.promotionReplacement)) return false
    if (billing.value === 'all') return true
    if (billing.value === 'once' && !budget.value && !quota.value)
      return item.hasOneTimePackage === true && !item.promotionReplacement
    return !!match
  })
  if (byPrice.value) list.sort((a, b) => (a.match?.price ?? Infinity) - (b.match?.price ?? Infinity) || a.index - b.index)
  return list
})
const rowGroups = computed(() => [
  { deferred: false, rows: rows.value.filter(row => !isDeferredAirport(row.item.id)) },
  { deferred: true, rows: rows.value.filter(row => isDeferredAirport(row.item.id)) },
].filter(group => group.rows.length))
const primaryCount = computed(() => props.airports.filter(item => !isDeferredAirport(item.id)).length)
const deferredCount = computed(() => props.airports.length - primaryCount.value)
const choices = computed(() => selected.value.flatMap(id => {
  const offer = offers.value.find(o => o.item.id === id)
  if (!offer) return []
  const item = props.airports[offer.index - 1]
  return [{ item: offer.item, monthly: findOffer(item, 'monthly', billing.value === 'monthly' ? budget.value : 0, quota.value),
    once: findOffer(item, 'once', billing.value === 'once' ? budget.value : 0, quota.value) }]
}))
function reset() {
  search.value = ''
  billing.value = 'all'
  checked.value = false
  universal.value = false
  budget.value = 0
  quota.value = 0
  byPrice.value = false
  bringIntoView()
}
function changeMode() {
  budget.value = 0
  quota.value = 0
  byPrice.value = false
  bringIntoView()
}
function amountChanged() {
  if (billing.value === 'all' && (budget.value || quota.value)) billing.value = 'monthly'
  bringIntoView()
}
function bringIntoView() {
  if (heading.value && heading.value.getBoundingClientRect().top < 0)
    heading.value.scrollIntoView({ block: 'start' })
}
function toggleCompare(id: string) {
  const at = selected.value.indexOf(id)
  if (at !== -1) selected.value.splice(at, 1)
  else if (selected.value.length < 3) selected.value.push(id)
}
</script>

<template>
  <div class="airport-ranking-wrap vpn-finder" :class="{ 'by-mode': billing !== 'all' }" @keydown.esc="!panel?.open && reset()">
    <div ref="heading" class="finder-heading">
      <span class="finder-count" role="status" aria-atomic="true">{{ active ? rows.length + ' / ' + airports.length : primaryCount }} 家<span v-if="!active && deferredCount"> · 另有 {{ deferredCount }} 家</span></span>
      <div class="finder-shortcuts">
        <button type="button" class="filter-checked" :aria-pressed="checked" @click="checked = !checked; bringIntoView()">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 3 5v5q0 5 7 8 7-3 7-8V5Z"/><path d="m7 10 2 2 4-4"/></svg>只看核价
        </button>
        <a class="finder-info" href="#price-source">
          <svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M10 9v5m0-9v2"/></svg><span><span>价格</span>说明</span>
        </a>
        <a href="#quick-choice">怎么选<span aria-hidden="true"> ↓</span></a>
      </div>
    </div>
    <div class="ranking-filters finder-filters" role="search" aria-label="筛选机场汇总表">
      <label class="find-name">
        <svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/></svg>
        <input v-model="search" type="search" placeholder="搜索机场" aria-label="搜索机场名称" autocomplete="off" @input="bringIntoView" />
      </label>
      <div class="finder-modes" role="radiogroup" aria-label="计费方式">
        <label v-for="m in modes" :key="m.key" :class="{ chosen: billing === m.key }">
          <input v-model="billing" type="radio" name="airport-billing" :value="m.key"
            :aria-label="m.key === 'once' ? '有不限时包' : m.text" @change="changeMode" />{{ m.text }}
        </label>
      </div>
      <label class="find-select">
        <select v-model.number="budget" :aria-label="billing === 'once' ? '流量包总价上限' : '月付预算上限'" @change="amountChanged">
          <option :value="0">{{ billing === 'once' ? '总价不限' : '月预算不限' }}</option>
          <option v-for="n in [5,10,15,20,25,30,50,80,100,150,200,300,500]" :key="n" :value="n">≤ {{ n }} 元{{ billing === 'once' ? '' : '/月' }}</option>
        </select>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </label>
      <label class="find-select">
        <select v-model.number="quota" :aria-label="billing === 'once' ? '流量包最低额度' : '每月最低流量'" @change="amountChanged">
          <option :value="0">{{ billing === 'once' ? '流量不限' : '月流量不限' }}</option>
          <option v-for="n in [20,50,100,128,150,200,300,500,1000,2000]" :key="n" :value="n">≥ {{ n }} GB</option>
        </select>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </label>
      <label class="find-flag"><input v-model="universal" type="checkbox" @change="bringIntoView" />通用订阅</label>
      <button type="button" class="find-reset" :disabled="!active" @click="reset">重置</button>
    </div>
    <div v-if="billing !== 'all'" class="finder-tip">
      <span>{{ billing === 'monthly' ? '按月付或 30 天的实付价和流量筛选' : '按整包价格和流量筛选，每年重置的看一年额度' }}，每家显示符合条件的最低一档，两组内分别排序。</span>
      <button type="button" :aria-pressed="byPrice" @click="byPrice = !byPrice">{{ byPrice ? '恢复原序' : '低价优先 ↑' }}</button>
    </div>
    <p v-if="!rows.length" class="ranking-empty">没找到符合条件的套餐。<button type="button" @click="reset">查看全部 {{ airports.length }} 家</button></p>
    <component v-for="group in rowGroups" :key="String(group.deferred)" :is="group.deferred ? 'details' : 'div'"
      :class="{ 'airport-deferred': group.deferred }" :open="group.deferred && active ? true : undefined">
      <summary v-if="group.deferred">暂未核实及其他入口（{{ group.rows.length }} 家）</summary>
      <table :id="group.deferred ? 'secondary-provider-overview' : 'provider-overview'" class="airport-ranking-table finder-table" :aria-label="group.deferred ? '暂未核实及其他机场入口' : '机场套餐对照表'">
      <colgroup><col/><col/><col/><col/><col/><col/></colgroup>
      <thead><tr>
        <th scope="col">机场名称</th>
        <th scope="col">{{ column }}</th>
        <th scope="col">通用订阅</th>
        <th scope="col">有不限时包</th>
        <th scope="col">相关链接</th>
        <th scope="col" class="compare-heading">对比</th>
      </tr></thead>
      <tbody>
        <tr v-for="row in group.rows" :key="row.item.id" :class="{ comparing: selected.includes(row.item.id) }">
          <td class="airport-ranking-name">
            <div class="airport-ranking-provider">
              <span class="airport-ranking-rank" :aria-label="'列表序号 ' + row.index">{{ row.index }}</span>
              <a :href="'#' + row.item.id">{{ row.item.name }}</a>
              <span v-if="row.item.rankChangeLabel && row.item.rankChangeLabel !== '-'" class="find-change" :class="{ down: row.item.rankChangeLabel.startsWith('↓') }"
                :title="'名次变化 ' + row.item.rankChangeLabel">{{ row.item.rankChangeLabel }}</span>
            </div>
          </td>
          <td class="airport-ranking-plan">
            <template v-if="billing !== 'all' && !row.match">
              <a v-if="row.item.historicalPlansAsOf" class="find-pending" :href="'#' + row.item.id">查看套餐</a>
              <span v-else class="find-pending">包价待核</span>
            </template>
            <template v-else-if="row.price">
              <span class="finder-offer" :title="row.match?.title"><strong>{{ row.price }}</strong><span>{{ row.data }}</span></span>
              <span v-if="row.item.id === '冲上云霄' && row.item.historicalPlansAsOf && !row.match" class="find-pending">历史价 · {{ row.item.historicalPlansAsOf }}</span>
            </template>
            <span v-else class="find-pending">{{ row.data }}</span>
          </td>
          <td v-for="field in (['universalSubscription', 'hasOneTimePackage'] as const)" :key="field" class="finder-bool">
            <span class="finder-bool-label">{{ field === 'universalSubscription' ? '通用订阅' : '不限时包' }}</span>
            <span v-if="row.item.promotionReplacement" aria-label="不适用">—</span>
            <span v-else :aria-label="bool(row.item[field])" :title="bool(row.item[field])" :class="{'finder-yes':row.item[field] === true}">
              <svg v-if="row.item[field] === true" aria-hidden="true" viewBox="0 0 20 20"><path d="m4 10 4 4 8-9"/></svg>
              <template v-else>{{ row.item[field] === false ? '无' : '待核' }}</template>
            </span>
          </td>
          <td class="finder-links">
            <a v-if="row.item.reviewHref" :href="row.item.reviewHref" :aria-label="row.item.name + ' 评测'">评测</a>
            <a v-if="row.item.id === 'ssone'" :href="row.item.officialHref" target="_blank" rel="sponsored nofollow noopener"
              aria-label="SSONE 旧入口，前往 FlyBit" title="旧入口会转到 FlyBit">FlyBit</a>
            <a v-else-if="!row.item.officialEntryPending" :href="row.item.officialHref" target="_blank" rel="sponsored nofollow noopener"
              :aria-label="row.item.promotionReplacement ? '前往 ' + row.item.promotionReplacement : row.item.name + ' 官网'">{{ row.item.promotionReplacement ? '前往' : '官网' }}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg></a>
            <span v-else>入口待核</span>
            <a v-if="row.item.telegramHref" :href="row.item.telegramHref" target="_blank" rel="nofollow noopener" :aria-label="row.item.name + ' Telegram 群组或频道'" title="Telegram 群组或频道">
              <svg class="find-tg" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 2 10.5l7 2.4L18 6l-7 8 6.5 5Z" /></svg>
            </a>
            <span v-else aria-label="暂无群组">—</span>
          </td>
          <td class="find-compare">
            <span v-if="row.item.historicalPlansAsOf && !row.item.promotionReplacement" aria-label="暂无可比套餐">—</span>
            <label v-else-if="!row.item.promotionReplacement">
              <input type="checkbox" :checked="selected.includes(row.item.id)" :aria-label="'对比 ' + row.item.name"
                :disabled="selected.length === 3 && !selected.includes(row.item.id)" @change="toggleCompare(row.item.id)" />
              <span>对比</span>
            </label>
          </td>
        </tr>
      </tbody>
    </table>
    </component>
    <div v-if="choices.length" class="compare-tray">
      <span aria-live="polite">已选 {{ choices.length }} / 3</span>
      <button v-for="c in choices" :key="c.item.id" class="find-chip" type="button" :aria-label="'移除 ' + c.item.name" @click="toggleCompare(c.item.id)">{{ c.item.name }} ×</button>
      <button type="button" class="find-clear" @click="selected = []">清空</button>
      <button type="button" class="find-go" :disabled="choices.length < 2" @click="panel?.showModal()">{{ choices.length === 1 ? '再选一家' : '对比套餐' }}</button>
    </div>
    <dialog ref="panel" aria-labelledby="finder-dialog-title" class="find-dialog" @click.self="panel?.close()">
      <div v-if="choices.length" class="compare-body">
        <div class="compare-top"><strong id="finder-dialog-title">套餐对比</strong><button type="button" autofocus aria-label="关闭对比" @click="panel?.close()">×</button></div>
        <p>{{ quota ? '流量至少 ' + quota + ' GB。' : '' }}{{ budget ? (billing === 'monthly' ? '月付' : '整包') + '不超过 ' + budget + ' 元。' : '' }}各取符合条件的最低价，没找到的用「—」表示。</p>
        <div class="compare-grid" :style="{ '--choices': choices.length }">
          <section v-for="c in choices" :key="c.item.id">
            <strong>{{ c.item.name }}</strong>
            <span class="compare-source">{{ quoteDate(c.item) ? '官网标价' : '站内评测' }}</span>
            <template v-for="kind in (['monthly','once'] as const)" :key="kind">
              <small>{{ kind === 'monthly' ? '月付' : '不限时包' }}</small>
              <b>{{ c[kind] ? c[kind]?.price + ' 元' : '—' }}</b>
              <span>{{ allowance(c[kind], kind) }}</span>
            </template>
            <small>通用订阅</small><span>{{ bool(c.item.universalSubscription) }}</span>
            <a v-if="c.item.reviewHref" :href="c.item.reviewHref">读评测</a>
          </section>
        </div>
        <p>不限时包看总量，标“每年重置”的看一年额度。未计优惠和年付折算。</p>
      </div>
    </dialog>
    <div id="price-source" class="finder-note">
      <p><strong>价格说明</strong>　点机场名看完整套餐。想看我在官网核对过的套餐，点“只看核价”。历史价不参与比价。</p>
      <p>月付含 30 天套餐，不算折扣，也不把年费平摊到每月。价格和流量取自同一档套餐，GB 和 GiB 按标称数字筛选，保留原单位。</p>
      <p>官网标“一次性”的套餐归入“不限时”，写明 365 天等有效期的除外。标“每年重置”的只付一次钱，流量按年重置。</p>
      <p>勾选“通用订阅”后，只显示确认能导入第三方客户端的机场。<a href="#airport-comparison">返回汇总表 ↑</a></p>
    </div>
  </div>
</template>

<style src="../styles/vpn-finder.css"></style>
<style src="../styles/vpn-details.css"></style>
