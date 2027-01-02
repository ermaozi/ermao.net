---
title: 免费美区 Apple ID 共享账号，附 App Store 更新问题
createTime: 2027/01/02 19:27:57
updateTime: 2027/01/02 19:53:29
pageClass: reader-page
permalink: /blog/freeappleid/
tags:
  - Apple ID
  - 免费Apple ID
  - 美区Apple ID
  - Shadowrocket
  - 小火箭
  - iOS美区账号
  - 共享账号
  - App Store
  - 跨区下载
description: 美区及其他地区的共享 Apple ID。更新 App 时弹出别人的邮箱是怎么回事，误登 iCloud 了怎么办。
---

免费美区及其他地区 Apple ID 列表如下，点击即可复制账号和密码。**仅在 App Store 登录，请勿登录系统「设置」或 iCloud。**

<!-- more -->

## 免费 Apple ID 共享账号 {#最新免费外区-apple-id-账号池-实时更新}

<section class="account-options" aria-labelledby="account-options-title">
  <h3 id="account-options-title">Apple ID 购买选项</h3>
  <p>打算长期使用或购买应用，请先<a href="https://support.apple.com/zh-cn/108647">按 Apple 官方指引创建自己的账户</a>。</p>
  <a class="account-offer-link" href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" aria-label="查看 Apple ID 购买选项 — hxlacc.com">查看 Apple ID 购买选项</a>
  <p class="account_warring">不要把别人的账户登录到系统设置或 iCloud。</p>
  <p class="account-offer-note">通过此入口购买，我们可能获得佣金。购买前请核对地区、应用授权及账号控制权；并非本站 VIP，不保证有货。</p>
</section>

<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; padding: 10px 16px; background-color: var(--vp-c-bg-alt); border-radius: 8px;">
  <div style="color: var(--vp-c-text-2); font-size: 14px;">
    更新时间：{{ updateTime || (loading ? '加载中...' : '暂无更新时间') }}
  </div>
  <button class="refresh-btn" @click="fetchData" :disabled="loading">
    <span v-if="loading">刷新中...</span>
    <span v-else>刷新</span>
  </button>
</div>

<div class="account-region-filters" role="group" aria-label="按地区筛选账号">
  <button type="button" class="account-region-btn" :aria-pressed="selectedRegion === ''" @click="selectedRegion = ''">全部（{{ availableAccounts.length }}）</button>
  <button v-for="region in regions" :key="region" type="button" class="account-region-btn" :aria-pressed="selectedRegion === region" @click="selectedRegion = region">{{ region }}（{{ getRegionCount(region) }}）</button>
</div>

<p v-if="!loading && !error && unavailableCount > 0" class="account-unavailable" role="status">部分免费账号暂不可用。</p>

<div ref="accountPool" class="account-pool" :aria-busy="loading">
  <div v-if="loading && !hasLoaded" class="account-loading" role="status">
    <div class="account-grid account-grid-skeleton" aria-hidden="true">
      <div v-for="slot in 2" :key="slot" class="account-skeleton-card"></div>
    </div>
    <p class="account-loading-label">正在获取最新账号信息...</p>
  </div>

  <p v-else-if="error" class="account-error" role="alert">{{ error }}</p>

  <p v-else-if="accounts.length === 0" class="account-loading-label" role="status">当前列表为空，请稍后刷新；这不代表已检查任何账号的可用性。</p>

  <div v-else-if="filteredAccounts.length > 0" class="account-grid">
    <Card v-for="acc in filteredAccounts" :key="acc.email">
      <Badge :type="getBadgeType(getAccountRegion(acc))" :text="getAccountRegion(acc)" />
      <span class="account_warring">不要将他人账户登录到系统设置或 iCloud。</span>
      <br><br>
      账号 <code>{{ acc.email }}</code>
      <br><br>
      密码 <Plot trigger="click" effect="blur"><code>{{ acc.password }}</code></Plot>
      <br><br>
      <button class="copy-btn" @click="copy(acc.email, acc, 'email')">
          {{ acc.copiedEmail ? '已复制' : '复制账号' }}
      </button>
      <button class="copy-btn" @click="copy(acc.password, acc, 'password')">
          {{ acc.copiedPassword ? '已复制' : '复制密码' }}
      </button>
    </Card>
  </div>
</div>


<style>
.account-pool {
  min-height: 0;
}
.account-loading-label,
.account-error {
  text-align: center;
  padding: 20px;
}
.account-loading-label {
  color: var(--vp-c-text-2);
}
.account-error {
  color: red;
}
.account_warring {
  color: #ff4d4f;
  font-size: 13px;
  margin: 4px;
}
.account-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.account-region-filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  margin-bottom: 12px;
  padding: 2px 2px 6px;
}
.account-region-btn {
  flex-shrink: 0;
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
  cursor: pointer;
}
.account-region-btn:hover,
.account-region-btn[aria-pressed="true"] {
  border-color: var(--vp-c-brand);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand);
}

/* 强制清除 Card 组件可能自带的外边距 */
.account-grid > * {
  margin: 0 !important;
}
.account-skeleton-card {
  min-height: 260px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: linear-gradient(110deg, var(--vp-c-bg-soft) 8%, var(--vp-c-bg-alt) 18%, var(--vp-c-bg-soft) 33%);
}

.account-options {
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
}
.account-options h3 { margin-top: 0; }
.account-options .account_warring { color: #b42318; }
[data-theme="dark"] .account-options .account_warring { color: #ff9b91; }
.vp-doc .account-options a.account-offer-link {
  color: #ffffff;
  background-color: #174ea6;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid currentColor;
  border-radius: 6px;
  font-weight: 600;
  text-decoration: underline;
  overflow-wrap: anywhere;
}
[data-theme="dark"] .vp-doc .account-options a.account-offer-link {
  color: #10233f;
  background-color: #b9d7ff;
}
.account-offer-note {
  font-size: 0.875rem;
}

.copy-btn {
  cursor: pointer;
  margin-right: 8px;
  min-height: 44px;
  padding: 8px 12px;
  font-size: 13px;
  border: 1px solid var(--vp-c-gutter);
  background-color: transparent;
  color: var(--vp-c-text-2);
  border-radius: 4px;
  transition: all 0.3s ease;
}

.account-offer-link:focus-visible,
.account-region-btn:focus-visible,
.copy-btn:focus-visible,
.refresh-btn:focus-visible {
  outline: 2px solid var(--vp-c-brand);
  outline-offset: 3px;
}

.copy-btn:hover {
  border-color: var(--vp-c-brand);
  color: var(--vp-c-brand);
  background-color: var(--vp-c-bg-soft);
}

.refresh-btn {
  cursor: pointer;
  min-height: 44px;
  padding: 8px 12px;
  font-size: 13px;
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
  color: var(--vp-c-text-1);
  transition: all 0.3s;
}
.refresh-btn:hover:not(:disabled) {
  border-color: var(--vp-c-brand);
  color: var(--vp-c-brand);
}
.refresh-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (min-width: 768px) {
  .account-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>

## App Store 里换了账号，怎么还找我要原来的密码 {#常见问题与排错指南-faq}

<span id="_2-使用共享-apple-id-下载的应用-后续如何更新"></span>

举个例子，去年用一个美区账号下了小火箭，后来 App Store 又换回了自己的账号。平时点开小火箭照样能用，过了几个月，点一下「全部更新」，突然蹦出来一个眼生的邮箱。

这时候 App Store 找的，很可能就是去年下小火箭的那个账号。换个美区账号也没用，原来买过的 App 不会跟着转过去。

如果「设置」最上面写的还是你自己的名字，就让它好好待在那儿。把商店那个弹窗取消就行。

也别急着删了重装。小火箭删了，里面存的配置可能也跟着没了。趁着还能打开，导出一份，收好自己的订阅地址。再去自己的 App Store 搜一下，看看还能不能下、要不要重新花钱买，顺便对一下开发者和系统要求。

碰到 Telegram 强制更新，还得考虑删完以后能不能收到登录验证码。这个我[单独写了一篇](/blog/telegram-ios-update/)。

### 已经登到「设置」里了怎么办 {#_3-不小心把共享账号登录到系统设置里-怎么办}

把共享账号登录到系统「设置」或 iCloud，可能会同步照片、通讯录，也有手机被锁的风险。

如果「设置」顶部确实是别人的名字，别抹掉手机，也别恢复出厂设置。手机还能用的话，把自己的资料在本地备份好，再对照 [Apple 的退出说明](https://support.apple.com/zh-cn/104958)操作。有「退出登录但不抹掉」这个选项时，选它。要是让你输别人的密码，就停在这一步。

「退出登录」是灰色的，可以看看[屏幕使用时间的限制](https://support.apple.com/en-us/101973)。如果已经卡在「激活锁」页面，找找当时买手机的凭证，按 [Apple 的说明](https://support.apple.com/en-us/108934)申请协助，能否解除由 Apple 审核。

### Apple ID 被锁了 {#_1-为什么免费的苹果美区账号会提示-apple-id-已锁定}

有时只是 App Store 里的「媒体与购买项目」被停用了。弹窗里的字不一样，处理起来也不一样。

| 屏幕提示 | 账户本人可以做什么 |
| --- | --- |
| 因安全原因停用 | 按提示重设密码 |
| 已锁定或处于非活跃状态 | 申请恢复访问，由 Apple 审核 |
| “媒体与购买项目”账户被停用 | 按提示申请重新激活 |

以上恢复操作仅适用于你自己的账户。碰到要你输入别人密码、验证码或者让你付款的提示，取消就好。[Apple 中文说明](https://support.apple.com/zh-cn/102640) · [英文原文](https://support.apple.com/en-us/102640)

### 列表里的时间和地区标签怎么看

列表上方显示的是数据更新时间。标签颜色只区分地区，不代表账号通过了登录检测。美区账号也不一定买过小火箭。别拿共享账号充值、绑卡或者存自己的资料。

另一个可参考的来源是[桃子 ID 指南](https://www.taozi55.com/gongxiang/)，该站页面标注每 60 分钟刷新一次，可直接访问原站了解最新信息。

## 经常用的 App 还是自己买吧 {#适用场景与受众人群分析}

免费软件还好说，到了付费软件这儿，今天省下这笔钱，下次更新还得满世界找当初那个账号。我建议经常用的 App 还是用[自己的 Apple 账户](https://support.apple.com/zh-cn/108647)下载。

另外，买了小火箭，打开里面也是空的。已经有订阅的看[小火箭导入教程](/article/z747kgjd/)或 [Clash Mi 教程](/blog/clashmi/)。还没买机场的，这里写了 [iPhone 能用哪种订阅](/posts/vpn/#ios-subscription)，也整理了几家<a href="/posts/vpn/#monthly-airport-plans">按月付费的机场</a>。

## 多地区账户与其他渠道 {#技术前沿与进阶推荐}

自己有好几个地区的账号，嫌来回切换麻烦的，可以看看 [Asspp 使用限制](/blog/asspp-download-guide/) 和 [项目官方安全提醒](https://github.com/Lakr233/Asspp#-special-notice)。它用的是非官方接口，不能保证免验证、连接稳定或账号持续可用。

<span id="广告位招租"></span>

**推广说明**　<a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link">查看 Apple ID 购买选项</a> 是第三方推广链接，本站可能获得佣金。请先核实账户控制权与后续验证方式。购买账号不代表取得应用授权。商务联系 [admin@ermao.net](mailto:admin@ermao.net)。

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

// Only these two account-field placeholders are offers, never account credentials.
const isAccountOfferStatus = (value) => typeof value === 'string' &&
  /^(?:该地区账号不足|请购买VIP通道获取)$/.test(value.normalize('NFKC').replace(/\s+/g, '').toUpperCase())

const accounts = ref([])
const availableAccounts = computed(() => accounts.value.filter(acc => !isAccountOfferStatus(acc.email)))
const unavailableCount = computed(() => accounts.value.length - availableAccounts.value.length)
const selectedRegion = ref('')
const getAccountRegion = acc => acc.region.trim() || '未标注'
const getRegionCount = region => availableAccounts.value.filter(acc => getAccountRegion(acc) === region).length
const regions = computed(() => [...new Set(availableAccounts.value.map(getAccountRegion))])
const filteredAccounts = computed(() => selectedRegion.value
  ? availableAccounts.value.filter(acc => getAccountRegion(acc) === selectedRegion.value)
  : availableAccounts.value)
watch(regions, options => {
  if (selectedRegion.value && !options.includes(selectedRegion.value)) selectedRegion.value = ''
})
const updateTime = ref('')
const loading = ref(true)
const hasLoaded = ref(false)
const accountPool = ref(null)
// Preserve the visible FAQ reading position when asynchronous content shrinks.
// This pre-flush watcher measures the old DOM, then adjusts before the next paint.
watch(loading, async (isLoading, wasLoading) => {
  if (isLoading || !wasLoading || typeof window === 'undefined') return
  const faq = accountPool.value?.nextElementSibling
  if (!faq) return
  const before = faq.getBoundingClientRect().top
  if (before < 0 || before >= window.innerHeight) return
  await nextTick()
  if (!faq.isConnected) return
  const delta = faq.getBoundingClientRect().top - before
  if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' })
})
const error = ref('')
let activeController = null
let disposed = false

const getBadgeType = (region) => {
  if (region.includes('美')) return 'tip';
  if (region.includes('日')) return 'warning';
  if (region.includes('韩')) return 'danger';
  if (region.includes('中') || region.includes('国区')) return 'tip';
  return 'info';
}

const fetchData = async () => {
  if (activeController || disposed) return
  const controller = new AbortController()
  activeController = controller
  loading.value = true;
  error.value = '';
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch('https://api.ermao.net/get_apple_id', { signal: controller.signal })
    if (!res.ok) throw new Error('网络请求失败')
    const data = await res.json()
    if (!Array.isArray(data?.accounts) || !data.accounts.every(acc =>
      acc && typeof acc === 'object' && !Array.isArray(acc) && ['region', 'email', 'password'].every(key => typeof acc[key] === 'string')
    ) || (data.updated_at != null && typeof data.updated_at !== 'string')) throw new Error('Invalid account list response')
    if (disposed || activeController !== controller) return
    // 为每个账号添加复制状态标记
    accounts.value = (data.accounts || []).map(acc => ({
        ...acc,
        copiedEmail: false,
        copiedPassword: false
    }))
    updateTime.value = data.updated_at || ''
  } catch (e) {
    if (disposed || activeController !== controller) return
    console.error(e)
    error.value = e?.name === 'AbortError' ? '请求超时，请检查网络后刷新重试' : '获取账号失败，请稍后刷新重试'
  } finally {
    clearTimeout(timeout)
    if (activeController === controller) {
      activeController = null
      if (!disposed) {
        hasLoaded.value = true
        loading.value = false
      }
    }
  }
}

onMounted(() => {
  fetchData()
})

onBeforeUnmount(() => {
  disposed = true
  activeController?.abort()
  activeController = null
})

const copy = (text, acc, type) => {
  if (isAccountOfferStatus(acc.email)) return

  const onSuccess = () => {
      if (type === 'email') acc.copiedEmail = true;
      if (type === 'password') acc.copiedPassword = true;
      
      // 2秒后恢复状态
      setTimeout(() => {
        if (type === 'email') acc.copiedEmail = false;
        if (type === 'password') acc.copiedPassword = false;
      }, 2000);
  };

  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(err => {
      console.error('复制失败: ', err);
      fallbackCopy(text, onSuccess);
    });
  } else {
    fallbackCopy(text, onSuccess);
  }
}

const fallbackCopy = (text, onSuccess) => {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  try {
      if (!document.execCommand('copy')) throw new Error('Clipboard copy declined');
      onSuccess();
  } catch (err) {
      console.error('复制失败: ', err);
      alert('复制失败，请手动复制');
  }
  document.body.removeChild(textarea);
}
</script>
