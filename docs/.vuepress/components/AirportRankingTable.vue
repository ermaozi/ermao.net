<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { useLang } from 'vuepress/client'
import { getAirportSummaryList, type AirportBoolean } from '../data/airports'
import { localizeAirportRecord } from '../data/airports-i18n'

const props = defineProps<{ filterable?: boolean; includeNewListings?: boolean; newListingIds?: string[] }>()
const listedAirports = computed(() =>
  getAirportSummaryList(props.includeNewListings, props.newListingIds),
)

const lang = useLang()
const isEnglish = computed(() => lang.value?.startsWith('en'))
const airports = computed(() =>
  listedAirports.value.map(item => isEnglish.value ? localizeAirportRecord(item) : item),
)

const previewCount = 8
const expanded = ref(false)
const ranking = ref<HTMLTableElement | null>(null)
const query = ref('')
const universalOnly = ref(false)
const oneTimeOnly = ref(false)
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '')
const matches = computed(() => {
  const term = normalize(query.value)
  return airports.value.map(item => {
    if (universalOnly.value && (item.promotionReplacement || item.universalSubscription !== true)) return false
    if (oneTimeOnly.value && (item.promotionReplacement || item.hasOneTimePackage !== true)) return false
    return !term || normalize(item.name).includes(term) || normalize(item.id).includes(term)
  })
})
const resultCount = computed(() => matches.value.filter(Boolean).length)
// Search always covers the whole list and keeps the original provider numbers.
const preview = computed(() => props.filterable && !isEnglish.value
  && airports.value.length > previewCount && !normalize(query.value)
  && !universalOnly.value && !oneTimeOnly.value)
async function togglePreview() {
  expanded.value = !expanded.value
  await nextTick()
  // Keep the reading position when rows are inserted above the button.
  const first = expanded.value ? previewCount : 0
  const link = ranking.value?.tBodies[0]?.rows[first]?.querySelector('a')
  link?.focus({ preventScroll: true })
  link?.scrollIntoView({ block: 'center' })
}

function resetFilters() {
  query.value = ''
  universalOnly.value = false
  oneTimeOnly.value = false
}

const boolText = (value: AirportBoolean) => {
  if (value === true) return '✔'
  if (value === false) return '✘'
  return isEnglish.value ? 'Unknown' : '待补'
}

const boolClass = (value: AirportBoolean) => ({
  'is-yes': value === true,
  'is-no': value === false,
  'is-unknown': value === 'unknown',
})

const changeClass = (value?: string) => ({
  'is-up': value?.startsWith('↑'),
  'is-down': value?.startsWith('↓'),
  'is-new': value === '新上' || value === 'New',
})

const changeText = (value?: string) =>
  isEnglish.value && value === '新上' ? 'New' : value || '-'

const localizedHref = (href?: string) =>
  href && isEnglish.value && href.startsWith('/') && !href.startsWith('/en/')
    ? `/en${href}`
    : href

const labels = computed(() => isEnglish.value
  ? {
      name: 'No. / Provider',
      number: 'List number',
      official: 'Site',
      universal: 'Standard subscription',
      universalShort: 'Sub.',
      minimum: 'Lowest listed plan',
      nonExpiring: 'No expiry',
      group: 'TG',
      details: 'View',
      change: 'Change',
      none: 'None',
      visit: 'View',
    }
  : {
      name: '序号 / 机场',
      number: '列表序号',
      official: '官网',
      universal: '通用订阅',
      universalShort: '通用订阅',
      minimum: '入门套餐记录',
      nonExpiring: '不限时',
      group: '群组',
      details: '详情',
      change: '变化',
      none: '暂无',
      visit: '前往',
    },
)
</script>

<template>
  <div class="airport-ranking-wrap">
    <div v-if="filterable && !isEnglish" class="ranking-filters" role="search" aria-label="筛选机场汇总表">
      <input v-model="query" type="search" placeholder="输入机场名称" aria-label="搜索机场名称" autocomplete="off" @keydown.esc="resetFilters" />
      <div class="ranking-options">
        <label><input v-model="universalOnly" type="checkbox" />通用订阅</label>
        <label><input v-model="oneTimeOnly" type="checkbox" />有不限时包</label>
      </div>
      <div class="ranking-feedback">
        <span role="status" aria-atomic="true">{{ preview && !expanded ? '前 ' + previewCount : resultCount }} / {{ airports.length }} 家</span>
        <button type="button" :disabled="!query && !universalOnly && !oneTimeOnly" @click="resetFilters">重置</button>
      </div>
    </div>
    <p v-if="filterable && !resultCount" class="ranking-empty">没有匹配的记录。试试缩短名称，或取消一个筛选条件。</p>
    <table v-show="!filterable || resultCount > 0" ref="ranking" class="airport-ranking-table"
      :id="filterable && !isEnglish ? 'provider-overview' : undefined">
      <colgroup>
        <col class="airport-ranking-col-name">
        <col class="airport-ranking-col-link">
        <col class="airport-ranking-col-bool">
        <col class="airport-ranking-col-plan">
        <col class="airport-ranking-col-bool">
        <col class="airport-ranking-col-short">
        <col class="airport-ranking-col-short">
        <col class="airport-ranking-col-change">
      </colgroup>
      <thead>
        <tr>
          <th>{{ labels.name }}</th>
          <th>{{ labels.official }}</th>
          <th :title="labels.universal">{{ labels.universalShort }}</th>
          <th>{{ labels.minimum }}</th>
          <th>{{ labels.nonExpiring }}</th>
          <th>{{ labels.group }}</th>
          <th>{{ labels.details }}</th>
          <th>{{ labels.change }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in airports" :key="item.id" v-show="!filterable || matches[index]"
          :class="{ 'ranking-extra': preview && !expanded && index >= previewCount }">
          <td class="airport-ranking-name" :data-label="labels.name">
            <span class="airport-ranking-provider">
              <span class="airport-ranking-rank" :aria-label="`${labels.number} ${index + 1}`">{{ index + 1 }}</span>
              <a :href="`#${item.id}`">{{ item.name }}</a>
            </span>
          </td>
          <td class="airport-ranking-link" :data-label="labels.official">
            <a
              :href="item.officialHref"
              target="_blank"
              rel="sponsored nofollow noopener"
              :class="{ 'airport-ranking-replacement': item.promotionReplacement }"
              :aria-label="item.promotionReplacement ? (isEnglish ? `Visit ${item.promotionReplacement}` : `前往 ${item.promotionReplacement}`) : (filterable && !isEnglish ? item.name + ' 官网' : undefined)"
            >{{ item.promotionReplacement ? (isEnglish ? 'Visit' : '前往') : labels.official }}</a>
          </td>
          <td class="airport-ranking-center" :data-label="labels.universal">
            <span v-if="!item.promotionReplacement" class="airport-ranking-bool" :class="boolClass(item.universalSubscription)">
              {{ boolText(item.universalSubscription) }}
            </span>
            <span v-else class="airport-ranking-muted">{{ labels.none }}</span>
          </td>
          <td class="airport-ranking-plan" :data-label="labels.minimum">
            {{ item.minPlanText }}
          </td>
          <td class="airport-ranking-center" :data-label="labels.nonExpiring">
            <span v-if="!item.promotionReplacement" class="airport-ranking-bool" :class="boolClass(item.hasOneTimePackage)">
              {{ boolText(item.hasOneTimePackage) }}
            </span>
            <span v-else class="airport-ranking-muted">{{ labels.none }}</span>
          </td>
          <td class="airport-ranking-link" :data-label="labels.group">
            <a
              v-if="item.telegramHref"
              :href="item.telegramHref"
              target="_blank"
              rel="nofollow noopener"
              :aria-label="filterable && !isEnglish ? item.name + ' Telegram 群组或频道' : undefined"
            >TG</a>
            <span v-else class="airport-ranking-muted">{{ labels.none }}</span>
          </td>
          <td class="airport-ranking-link" :data-label="labels.details">
            <a v-if="item.reviewHref" :href="localizedHref(item.reviewHref)" :aria-label="filterable && !isEnglish ? item.name + ' 评测' : undefined">{{ filterable && !isEnglish ? '评测' : labels.visit }}</a>
            <span v-else class="airport-ranking-muted">{{ labels.none }}</span>
          </td>
          <td :data-label="labels.change">
            <span class="airport-ranking-change" :class="changeClass(item.rankChangeLabel)">
              {{ changeText(item.rankChangeLabel) }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="preview" class="ranking-footer">
      <button type="button" aria-controls="provider-overview" :aria-expanded="expanded" @click="togglePreview">
        {{ expanded ? '收起列表' : '展开全部 ' + airports.length + ' 家' }}
      </button>
      <a href="#quick-choice">按用量选套餐</a>
    </div>
  </div>
</template>

<style scoped>
/* Keep every row available when the browser runs without JavaScript. */
.ranking-footer { display: none; }
@media (scripting: enabled) {
  .airport-ranking-wrap .airport-ranking-table tr.ranking-extra { display: none; }
  .ranking-footer {
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    gap: 8px;
    padding: 3px 6px;
    font-size: 14px;
  }
  .ranking-footer button, .ranking-footer a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    cursor: pointer;
    color: var(--reader-ink, var(--vp-c-brand-1));
    font-weight: 600;
  }
}
@media (scripting: none) {
  .ranking-filters { display: none !important; }
}
@media print {
  .airport-ranking-wrap .airport-ranking-table tr.ranking-extra { display: table-row; }
  .ranking-footer, .ranking-filters { display: none !important; }
}

.ranking-filters, .ranking-options, .ranking-feedback, .ranking-filters label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 16px;
}
.ranking-filters {
  padding: 10px 14px;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 14px;
}
.ranking-filters input[type="search"] {
  width: 0;
  flex: 1 1 155px;
  min-width: 0;
  padding: 0 12px;
  min-height: 40px;
  font: inherit;
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-border);
  background: var(--vp-c-bg-soft);
  border-radius: 8px;
}
.ranking-filters label, .ranking-feedback button {
  gap: 6px;
  min-height: 40px;
  cursor: pointer;
}
.ranking-filters input[type="checkbox"] {
  appearance: auto;
  width: 16px;
  height: 16px;
  accent-color: var(--vp-c-brand-1);
}
.ranking-feedback {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-2);
}
.ranking-feedback button { color: var(--vp-c-brand-1); font-weight: 600; }
.ranking-feedback button:disabled { color: var(--vp-c-text-3); cursor: default; }
.ranking-filters :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.ranking-empty { padding: 8px 16px; }
@media (max-width: 719px) {
  .ranking-filters { padding: 10px 10px 4px; gap: 2px 12px; font-size: 13px; }
  .ranking-filters input[type="search"] { flex-basis: 100%; min-height: 44px; font-size: 16px; }
  .ranking-options, .ranking-feedback { gap: 10px; }
  .ranking-filters label, .ranking-feedback button { min-height: 44px; }
}

.airport-ranking-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow: visible;
  margin: 1rem 0 1.8rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
}

.airport-ranking-table {
  display: table;
  width: 100%;
  min-width: 0;
  margin: 0;
  border-collapse: collapse;
  font-size: 14px;
  table-layout: fixed;
  white-space: normal;
}

.airport-ranking-col-name {
  width: 23%;
}

.airport-ranking-col-link {
  width: 8%;
}

.airport-ranking-col-bool {
  width: 10%;
}

.airport-ranking-col-plan {
  width: 24%;
}

.airport-ranking-col-short {
  width: 7%;
}

.airport-ranking-col-change {
  width: 11%;
}

.airport-ranking-table th,
.airport-ranking-table td {
  padding: 9px 8px;
  border: 0;
  border-bottom: 1px solid var(--vp-c-border);
  vertical-align: middle;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: normal;
}

.airport-ranking-table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
  font-weight: 700;
  text-align: left;
  white-space: normal;
}

.airport-ranking-table tbody tr:last-child td {
  border-bottom: 0;
}

.airport-ranking-provider {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.airport-ranking-provider a {
  min-width: 0;
  overflow-wrap: anywhere;
}

.airport-ranking-rank {
  display: inline-flex;
  width: 26px;
  height: 26px;
  align-items: center;
  justify-content: center;
  flex: none;
  border-radius: 999px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  font-size: 12px;
  font-weight: 700;
  vertical-align: middle;
}

.airport-ranking-center {
  text-align: center;
}

.airport-ranking-link {
  text-align: center;
}

.airport-ranking-replacement {
  white-space: nowrap;
}

.airport-ranking-plan {
  line-height: 1.5;
}

.airport-ranking-bool {
  font-weight: 700;
}

.airport-ranking-bool.is-yes {
  color: #16a34a;
}

.airport-ranking-bool.is-no {
  color: #dc2626;
}

.airport-ranking-bool.is-unknown,
.airport-ranking-muted {
  color: var(--vp-c-text-3);
}

.airport-ranking-change {
  color: var(--vp-c-text-2);
  font-weight: 700;
  white-space: nowrap;
}

.airport-ranking-change.is-up {
  color: #dc2626;
}

.airport-ranking-change.is-down {
  color: #16a34a;
}

.airport-ranking-change.is-new {
  color: var(--vp-c-text-1);
}

@media (max-width: 719px) {
  .airport-ranking-table {
    font-size: 13px;
  }

  .airport-ranking-table,
  .airport-ranking-table tbody,
  .airport-ranking-table tr,
  .airport-ranking-table td {
    display: block;
    width: 100%;
  }

  .airport-ranking-table thead {
    display: none;
  }

  .airport-ranking-table tr {
    padding: 10px 0;
    border-bottom: 1px solid var(--vp-c-border);
  }

  .airport-ranking-table tr:last-child {
    border-bottom: 0;
  }

  .airport-ranking-table td {
    display: grid;
    grid-template-columns: 84px minmax(0, 1fr);
    gap: 10px;
    padding: 5px 10px;
    border-bottom: 0;
    text-align: left;
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .airport-ranking-table td::before {
    color: var(--vp-c-text-3);
    content: attr(data-label);
    font-size: 12px;
    font-weight: 700;
  }

  .airport-ranking-center {
    text-align: left;
  }
}
@media (max-width: 719px) {
  .ranking-filters ~ .airport-ranking-table tbody tr {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    padding: 12px 12px 0;
    gap: 4px 8px;
    align-items: center;
  }
  .ranking-filters ~ .airport-ranking-table td {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    padding: 2px 0;
    min-width: 0;
  }
  .ranking-filters ~ .airport-ranking-table td::before { color: var(--vp-c-text-2); font-weight: 400; }
  .ranking-filters ~ .airport-ranking-table td:first-child {
    grid-area: 1 / 1 / 2 / 5;
    font-size: 15px;
    font-weight: 600;
  }
  .ranking-filters ~ .airport-ranking-table td:last-child {
    grid-area: 1 / 5 / 2 / 7;
    justify-content: end;
  }
  .ranking-filters ~ .airport-ranking-table td.airport-ranking-plan {
    grid-area: 2 / 1 / 3 / 7;
    font-size: 14px;
  }
  .ranking-filters ~ .airport-ranking-table td.airport-ranking-center {
    grid-row: 3;
    grid-column: span 3;
  }
  .ranking-filters ~ .airport-ranking-table td.airport-ranking-link {
    grid-row: 4;
    grid-column: span 2;
    justify-content: center;
  }
  .ranking-filters ~ .airport-ranking-table td:first-child::before,
  .ranking-filters ~ .airport-ranking-table td.airport-ranking-link::before { display: none; }
  .ranking-filters ~ .airport-ranking-table .airport-ranking-link a {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 44px;
    width: 100%;
  }
  .ranking-filters ~ .airport-ranking-table td.airport-ranking-link:has(.airport-ranking-muted)::before { display: block; }
  .ranking-filters ~ .airport-ranking-table .airport-ranking-link .airport-ranking-muted { font-size: 12px; }
}
</style>

