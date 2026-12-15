<script setup lang="ts">
import { computed, ref } from 'vue'
import { yunjing } from '../data/airport-quotes.json'

const monthly = yunjing.offers
  .filter(([period, , , unit]) => period === 'monthly' && unit === 'GiB')
  .map(([, price, limit, , name]) => ({ name: String(name).replace('⭐', ''), price: Number(price), limit: Number(limit) }))
  .sort((a, b) => a.price - b.price)

const usage = ref<number | ''>(80)
const share = ref(20)
function reset() {
  usage.value = 80
  share.value = 20
}

const estimate = computed(() => {
  const input = usage.value
  if (typeof input !== 'number' || !Number.isInteger(input * 10) || input < 0 || input > 9999) return
  // Tenths of GiB × integer percentages × tenths of a multiplier.
  // Compare scaled integers before formatting to avoid crossing a plan boundary.
  const tenths = Math.round(input * 10)
  const core = tenths * (100 - share.value)
  const pro = tenths * share.value
  const used = core * 8 + pro * 30
  const plan = monthly.find(item => item.limit * 10000 >= used)
  return {
    core: core / 1000, pro: pro / 1000, total: used / 10000, plan,
    left: plan ? (plan.limit * 10000 - used) / 10000 : 0,
  }
})
</script>

<template>
  <section class="yj-usage" aria-label="云镜节点流量计算器">
    <div class="yj-heading"><strong>按我的用量选月付</strong><button type="button" @click="reset">恢复示例</button></div>
    <div class="yj-fields">
      <label>
        <span>每月实际用量</span>
        <span class="yj-field"><input v-model.number="usage" type="number" min="0" max="9999" step="0.1" inputmode="decimal" :aria-invalid="!estimate" aria-label="每月实际用量，单位 GiB" /> GiB</span>
      </label>
      <label class="yj-range">
        <span>其中有多少走 Pro？ <b>{{ share }}%</b></span>
        <input v-model.number="share" type="range" min="0" max="100" step="1" aria-label="Pro 节点用量占比" :aria-valuetext="share + '%'" />
        <small v-if="estimate">Core 用 {{ estimate.core }} GiB　·　Pro 用 {{ estimate.pro }} GiB</small>
      </label>
    </div>
    <div class="yj-result" role="status" aria-atomic="true">
      <template v-if="estimate">
        <span>预计扣 <strong>{{ estimate.total }} GiB</strong></span>
        <span v-if="estimate.total === 0">本月没有用量</span>
        <span v-else-if="estimate.plan">{{ estimate.plan.name }} 月付 <strong>{{ estimate.plan.price }} 元</strong>，{{ estimate.left === 0 ? '刚好用完' : '还剩 ' + estimate.left + ' GiB' }}</span>
        <span v-else>超过了月付最高档的 {{ monthly.at(-1)?.limit }} GiB</span>
      </template>
      <span v-else>填 0 到 9999 之间的数字，最多一位小数。</span>
    </div>
    <div class="yj-hint">填设备实际用掉的流量。机场后台如果已经按倍率扣过，就别再算一遍了。</div>
  </section>
</template>

<style scoped>
.yj-usage {
  margin: 1.15rem 0; padding: 16px 20px; border: 1px solid var(--reader-rule);
  background: var(--reader-paper); border-radius: 12px; font-size: 14px; line-height: 1.55;
  font-variant-numeric: tabular-nums; color: var(--reader-muted);
}
.yj-heading, .yj-result, .yj-field, .yj-range > span { display: flex; justify-content: space-between; align-items: center; gap: 4px 12px; }
.yj-heading strong { font-size: 16px; color: var(--vp-c-text-1); }
.yj-heading button { color: var(--reader-ink); font: inherit; cursor: pointer; padding: 4px 0; }
.yj-heading button:hover { text-decoration: underline; }
.yj-fields { display: grid; grid-template-columns: minmax(104px,26%) 1fr; gap: 26px; margin: 12px 0 14px; }
.yj-field { border: 1px solid var(--reader-rule); background: var(--vp-c-bg); border-radius: 7px; margin-top: 7px; padding: 0 12px; }
.yj-field input { width: 100%; min-width: 0; font-size: 18px; font-weight: 600; line-height: 42px; color: var(--vp-c-text-1); background: transparent; }
.yj-field:focus-within { border-color: var(--reader-ink); }
.yj-range { min-width: 0; }
.yj-range b { color: var(--reader-alt); font-size: 16px; }
.yj-range input { display: block; appearance: auto; width: 100%; height: 26px; margin: 0; padding: 0; cursor: pointer; accent-color: var(--reader-alt); }
.yj-range small, .yj-hint { font-size: 13px; }
.yj-result { flex-wrap: wrap; border-top: 1px solid var(--reader-rule); padding-top: 10px; font-size: 15px; color: var(--vp-c-text-1); }
.yj-result strong { font-size: 19px; color: var(--reader-ink); }
.yj-hint { margin-top: 6px; }
@media (max-width: 600px) {
  .yj-usage { padding: 13px 14px; }
  .yj-fields { grid-template-columns: 1fr; gap: 10px; }
  .yj-fields > label:first-child { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .yj-field { width: 49%; padding: 0 8px; margin-top: 0; }
  .yj-field input { line-height: 38px; }
  .yj-range input { height: 32px; }
  .yj-result { flex-direction: column; align-items: flex-start; }
}
</style>
