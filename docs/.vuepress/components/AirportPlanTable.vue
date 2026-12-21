<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from 'vuepress/client'
import { airportRecords, type AirportPlan, type AirportRecord } from '../data/airports'
import { localizeAirportRecord, localizeResolvedAirportRecord } from '../data/airports-i18n'

const props = defineProps<{
  airportId: string
  listingOverride?: AirportRecord
}>()

const sourceAirport = computed(() =>
  props.listingOverride ?? airportRecords.find(item => item.id === props.airportId || item.name === props.airportId),
)

const lang = useLang()
const isEnglish = computed(() => lang.value?.startsWith('en'))
const airport = computed(() =>
  sourceAirport.value && isEnglish.value
    ? (props.listingOverride ? localizeResolvedAirportRecord(sourceAirport.value) : localizeAirportRecord(sourceAirport.value))
    : sourceAirport.value,
)
const archived = computed(() => !!props.listingOverride?.historicalPlansAsOf)
// The SSONE listing intentionally retains a FlyBit link, which cannot sell these plans.
const showPurchase = computed(() => !airport.value?.promotionReplacement && !archived.value && props.listingOverride?.id !== 'ssone')
const plans = computed(() => airport.value?.plans ?? [])
const fallback = computed(() => isEnglish.value ? 'See official site' : '以官网为准')
const labels = computed(() => isEnglish.value
  ? {
      plan: 'Plan',
      price: airport.value?.historicalPlansAsOf ? 'Historical price' : 'Price',
      traffic: 'Data',
      cycle: 'Billing/type',
      features: 'Features',
      purchase: 'Purchase',
      recommended: 'Recommended',
      empty: 'Plan prices are not yet available. Verify the current checkout page before purchasing.',
    }
  : {
      plan: '套餐',
      price: airport.value?.historicalPlansAsOf ? '历史价' : '价格',
      traffic: '流量',
      cycle: '周期/类型',
      features: '特点',
      purchase: '购买',
      recommended: '推荐',
      empty: '套餐价格待补充，购买前请以官网结算页为准。',
    },
)

const planPrice = (plan: AirportPlan) => {
  if (plan.priceText) return plan.priceText
  if (typeof plan.price === 'number') {
    const currency = plan.currency === 'USD' ? '$' : '¥'
    return `${currency}${plan.price}${plan.period ? `/${plan.period}` : ''}`
  }
  return fallback.value
}

// Do not infer a payment period from monthly traffic. Some annual plans reset monthly.
const archivedCycle = (plan: AirportPlan) => {
  if (plan.oneTime) return '一次性'
  const labels = [...(plan.priceText ?? '').matchAll(/\/\s*(半年|两年|三年|月|季|年)/g)]
  if (labels.length) return labels.map(m => m[1] + '付').join('、')
  return props.airportId === 'runway' && plan.type === '周期订阅' ? '月付' : '未注明'
}

const cleanFeature = (value: string) =>
  value
    .replace(/^.+?[：:]/, '')
    .replace(/保证|支持|提供|适合/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const splitFeature = (value: string) =>
  cleanFeature(value)
    .split(/[，,；;。]/)
    .map(item => item.trim())
    .filter(Boolean)

const trimLabel = (value: string) => (value.length > 16 ? `${value.slice(0, 16)}...` : value)

const planMeta = (plan: AirportPlan) => {
  if (archived.value && !plan.type && plan.features?.length === 1) return plan.features[0]
  const items = [plan.audience, ...(plan.features ?? []).flatMap(splitFeature)]
    .filter((item): item is string => Boolean(item))
    .filter(item => !/以官网|取决于节点|购买|续费|手动重置/.test(item))

  const uniqueItems = [...new Set(items.map(trimLabel))]
  return uniqueItems.slice(0, 2).join(isEnglish.value ? '; ' : '；') || plan.type || fallback.value
}
</script>

<template>
  <div v-if="airport && plans.length > 0" class="airport-plan-wrap">
    <template v-if="!archived">
      <p v-if="airport.historicalPlansAsOf" class="airport-plan-history">
        {{ isEnglish
          ? `Historical prices from the ${airport.historicalPlansAsOf} article version. Current prices and availability are unverified; ${airport.promotionReplacement ? "See the recommended alternative above." : "Purchase links open the provider’s current site."}`
          : `${airport.historicalPlansAsOf}版文章的历史价目；现价与是否仍在售待核实，${airport.promotionReplacement ? "替代推荐见上方。" : "购买链接用于查看商家当前套餐。"}` }}
      </p>
    </template>
    <table class="airport-plan-table">
      <thead>
        <tr>
          <th>{{ labels.plan }}</th>
          <th>{{ labels.price }}</th>
          <th>{{ labels.traffic }}</th>
          <th>{{ labels.cycle }}</th>
          <th>{{ labels.features }}</th>
          <th v-if="showPurchase">{{ labels.purchase }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="plan in plans"
          :key="[plan.name || plan.text, plan.billingCycle, plan.priceText, plan.traffic].join('|')"
          :class="{ 'is-recommended': plan.recommended && !airport.promotionReplacement && !archived }"
        >
          <td class="plan-name" :data-label="labels.plan">
            <span class="plan-name-content">
              <strong>{{ plan.name || plan.text }}</strong>
              <span v-if="plan.recommended && !airport.promotionReplacement && !archived" class="plan-badge">{{ labels.recommended }}</span>
            </span>
          </td>
          <td :data-label="labels.price">
            <span v-if="archived && /[；、]/.test(planPrice(plan))" class="cycle-prices">
              <span v-for="amount in planPrice(plan).split(/[；、]/)" :key="amount">{{ amount }}</span>
            </span>
            <template v-else>{{ planPrice(plan) }}</template>
          </td>
          <td :data-label="labels.traffic">{{ plan.traffic || fallback }}</td>
          <td :data-label="labels.cycle">
            <span>
              {{ plan.billingCycle || (archived ? archivedCycle(plan) : fallback) }}
              <small v-if="plan.type && (!archived || plan.type !== '周期订阅')">{{ plan.type }}</small>
            </span>
          </td>
          <td class="plan-meta" :data-label="labels.features">
            {{ planMeta(plan) }}
          </td>
          <td v-if="showPurchase" :data-label="labels.purchase">
            <a v-if="!airport.officialEntryPending"
              :href="plan.purchaseHref || airport.officialHref"
              target="_blank"
              rel="sponsored nofollow noopener"
            >{{ labels.purchase }}</a>
            <span v-else>{{ isEnglish ? 'Link under review' : '入口待核' }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else class="airport-plan-empty">
    {{ labels.empty }}
  </p>
</template>

<style scoped>
.airport-plan-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow: visible;
  margin: 1rem 0 1.6rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
}

.airport-plan-history {
  margin: 0;
  padding: 10px 12px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.airport-plan-table {
  display: table;
  width: 100%;
  min-width: 0;
  margin: 0;
  border-collapse: collapse;
  font-size: 14px;
  table-layout: fixed;
  white-space: normal;
}

.airport-plan-table th,
.airport-plan-table td {
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid var(--vp-c-border);
  vertical-align: middle;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.airport-plan-table thead th {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
  font-weight: 700;
  text-align: left;
  white-space: normal;
}

.airport-plan-table tbody tr:last-child td {
  border-bottom: 0;
}

.airport-plan-table tbody tr.is-recommended {
  background: color-mix(in srgb, var(--vp-c-brand-soft) 52%, transparent);
}

.plan-name {
  white-space: normal;
}

.plan-name strong {
  display: inline-block;
  margin-right: 6px;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.plan-badge {
  display: inline-flex;
  padding: 1px 7px;
  border-radius: 999px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.6;
}

.plan-meta {
  color: var(--vp-c-text-2);
  line-height: 1.6;
}

.airport-plan-table small {
  display: block;
  margin-top: 2px;
  color: var(--vp-c-text-3);
}

.airport-plan-empty {
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
  word-break: break-word;
}

@media (max-width: 719px) {
  .airport-plan-table {
    font-size: 13px;
  }

  .airport-plan-table,
  .airport-plan-table tbody,
  .airport-plan-table tr,
  .airport-plan-table td {
    display: block;
    width: 100%;
  }

  .airport-plan-table thead {
    display: none;
  }

  .airport-plan-table tr {
    padding: 10px 0;
    border-bottom: 1px solid var(--vp-c-border);
  }

  .airport-plan-table tr:last-child {
    border-bottom: 0;
  }

  .airport-plan-table td {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 10px;
    padding: 5px 10px;
    border-bottom: 0;
  }

  .airport-plan-table td::before {
    color: var(--vp-c-text-3);
    content: attr(data-label);
    font-size: 12px;
    font-weight: 700;
  }
}
</style>
