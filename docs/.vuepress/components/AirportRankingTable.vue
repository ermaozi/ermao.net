<script setup lang="ts">
import AirportFinder from './AirportFinder.vue'
import { computed } from 'vue'
import { useLang } from 'vuepress/client'
import { getAirportRecommendationList, isDeferredAirport, type AirportBoolean } from '../data/airports'
import { localizeEnglishComparisonRecord } from '../data/airports-i18n'

const props = defineProps<{ filterable?: boolean; includeNewListings?: boolean; newListingIds?: string[] }>()
const listedAirports = computed(() =>
  getAirportRecommendationList(props.includeNewListings, props.newListingIds),
)

const lang = useLang()
const isEnglish = computed(() => lang.value?.startsWith('en'))
const airports = computed(() =>
  listedAirports.value.map(item => isEnglish.value ? localizeEnglishComparisonRecord(item) : item),
)

const groups = computed(() => {
  const primary = airports.value.filter(item => !isDeferredAirport(item.id))
  const deferred = airports.value.filter(item => isDeferredAirport(item.id))
  return [
    { deferred: false, items: primary, offset: 0 },
    { deferred: true, items: deferred, offset: primary.length },
  ].filter(group => group.items.length)
})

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
  <AirportFinder v-if="filterable && !isEnglish" :airports="airports" />
  <div v-else class="airport-ranking-wrap">
    <component v-for="group in groups" :key="String(group.deferred)" :is="group.deferred ? 'details' : 'div'" :class="{ 'airport-deferred': group.deferred }">
      <summary v-if="group.deferred">{{ isEnglish ? 'Entries under review and other links' : '暂未核实及其他入口' }}（{{ group.items.length }}）</summary>
      <table class="airport-ranking-table">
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
        <tr v-for="(item, index) in group.items" :key="item.id">
          <td class="airport-ranking-name" :data-label="labels.name">
            <span class="airport-ranking-provider">
              <span class="airport-ranking-rank" :aria-label="`${labels.number} ${group.offset + index + 1}`">{{ group.offset + index + 1 }}</span>
              <a :href="`#${item.id}`">{{ item.name }}</a>
            </span>
          </td>
          <td class="airport-ranking-link" :data-label="labels.official">
            <a v-if="!item.officialEntryPending"
              :href="item.officialHref"
              target="_blank"
              rel="sponsored nofollow noopener"
              :class="{ 'airport-ranking-replacement': item.promotionReplacement }"
              :aria-label="item.promotionReplacement ? (isEnglish ? `Visit ${item.promotionReplacement}` : `前往 ${item.promotionReplacement}`) : undefined"
            >{{ item.promotionReplacement ? (isEnglish ? 'Visit' : '前往') : labels.official }}</a>
            <span v-else>{{ isEnglish ? 'Link under review' : '入口待核' }}</span>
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
            >TG</a>
            <span v-else class="airport-ranking-muted">{{ labels.none }}</span>
          </td>
          <td class="airport-ranking-link" :data-label="labels.details">
            <a v-if="item.reviewHref" :href="localizedHref(item.reviewHref)">{{ labels.visit }}</a>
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
    </component>
  </div>
</template>

<style scoped>
.airport-deferred { margin: 1rem 0; border: 1px solid var(--vp-c-border); border-radius: 6px; }
.airport-deferred > summary { padding: .6rem .8rem; cursor: pointer; font-weight: 600; }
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
</style>
