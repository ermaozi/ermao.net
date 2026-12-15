<script setup lang="ts">
import { computed, ref } from 'vue'
import { yunjing } from '../data/airport-quotes.json'

const core = ref<number | ''>(50)
const pro = ref<number | ''>(20)
function reset() {
  core.value = 50
  pro.value = 20
}

const monthly = yunjing.offers
  .filter(([cycle, , , unit]) => cycle === 'monthly' && unit === 'GiB')
  .map(([, price, limit, , name]) => ({ name: String(name).replace('⭐', ''), price: Number(price), limit: Number(limit) }))
  .sort((a, b) => a.price - b.price)

const valid = (n: number | ''): n is number =>
  typeof n === 'number' && n >= 0 && n <= 9999 && Number.isInteger(n * 10)

const estimate = computed(() => {
  if (!valid(core.value) || !valid(pro.value)) return
  // Work in hundredths so the 100 / 200 / 300 GiB boundaries stay exact.
  const a = Math.round(core.value * 10) * 8
  const b = Math.round(pro.value * 10) * 30
  const total = (a + b) / 100
  const plan = monthly.find(item => item.limit >= total)
  return {
    core: a / 100, pro: b / 100, total, plan,
    percent: total ? 100 * a / (a + b) : 0,
  }
})
</script>

<template>
  <section class="yj-usage" aria-label="云镜节点流量计算器">
    <div class="yj-heading"><strong>填每月实际用量</strong><button type="button" @click="reset">恢复示例</button></div>
    <div class="yj-hint">机场后台显示的已扣流量，别再乘一次倍率。</div>
    <div class="yj-inputs">
      <label>
        <span>Core 节点 · 0.8 倍</span>
        <span class="yj-field"><input v-model.number="core" type="number" inputmode="decimal" min="0" max="9999" step="0.1" aria-label="Core 节点实际用量，单位 GiB" :aria-invalid="!valid(core)" />GiB</span>
      </label>
      <label>
        <span>Pro 节点 · 3 倍</span>
        <span class="yj-field"><input v-model.number="pro" type="number" inputmode="decimal" min="0" max="9999" step="0.1" aria-label="Pro 节点实际用量，单位 GiB" :aria-invalid="!valid(pro)" />GiB</span>
      </label>
    </div>
    <div role="status" aria-atomic="true">
      <template v-if="estimate">
        <div class="yj-bar" aria-hidden="true">
          <i v-if="estimate.total" :style="{ width: estimate.percent + '%' }"></i>
          <i v-if="estimate.total" :style="{ width: (100 - estimate.percent) + '%' }"></i>
        </div>
        <div class="yj-key"><span>Core 扣 {{ estimate.core }} GiB</span><span>Pro 扣 {{ estimate.pro }} GiB</span></div>
        <div class="yj-result">
          <span>合计扣 <strong>{{ estimate.total }} GiB</strong></span>
          <span v-if="!estimate.total">两种节点都没用，不扣流量。</span>
          <span v-else-if="estimate.plan">{{ estimate.plan.name }} 月付 {{ estimate.plan.price }} 元，{{ estimate.plan.limit === estimate.total ? '刚好用完' : '还剩 ' + Number((estimate.plan.limit - estimate.total).toFixed(2)) + ' GiB' }}</span>
          <span v-else>超过了 Ultra 每月的 {{ monthly.at(-1)?.limit }} GiB</span>
        </div>
      </template>
      <div v-else class="yj-error">每项填 0 到 9999 之间的数字，最多一位小数。没用的那项填 0。</div>
    </div>
  </section>
</template>

<style scoped>
.yj-usage {
  margin: 1.15rem 0;
  padding: 18px 22px;
  border: 1px solid var(--reader-rule);
  background: var(--reader-paper);
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
  color: var(--reader-muted);
}
.yj-heading, .yj-key, .yj-result, .yj-field { display: flex; justify-content: space-between; align-items: center; gap: 6px 12px; }
.yj-heading strong { font-size: 16px; color: var(--vp-c-text-1); }
.yj-heading button { color: var(--reader-ink); font: inherit; cursor: pointer; padding: 5px 0; }
.yj-heading button:hover { text-decoration: underline; }
.yj-inputs { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; margin: 12px 0 18px; }
.yj-field { background: var(--vp-c-bg); border: 1px solid var(--reader-rule); padding: 0 12px; border-radius: 8px; margin-top: 5px; }
.yj-field input { width: 100%; min-width: 0; font-size: 18px; font-weight: 600; line-height: 42px; color: var(--vp-c-text-1); background: transparent; }
.yj-field:focus-within { border-color: var(--reader-ink); }
.yj-bar { display: flex; height: 12px; border-radius: 5px; background: var(--reader-rule); overflow: hidden; }
.yj-key { margin: 7px 0 13px; flex-wrap: wrap; }
.yj-key span::before { content: ''; display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; }
.yj-bar i, .yj-key span::before { background: var(--reader-ink); }
.yj-bar i + i, .yj-key span + span::before { background: var(--reader-alt); }
.yj-result { flex-wrap: wrap; border-top: 1px solid var(--reader-rule); padding-top: 12px; color: var(--vp-c-text-1); }
.yj-result strong { font-size: 22px; color: var(--reader-ink); margin-left: 3px; }
.yj-error { color: var(--vp-c-text-1); }
@media (max-width: 540px) {
  .yj-usage { padding: 12px; font-size: 13px; }
  .yj-heading strong { font-size: 15px; }
  .yj-inputs { gap: 10px; }
  .yj-field { gap: 3px; padding: 0 8px; }
  .yj-result { flex-direction: column; align-items: flex-start; gap: 1px; }
}
@media (scripting: none) { .yj-usage { display: none; } }
</style>
