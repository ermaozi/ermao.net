---
title: Shared U.S. Apple IDs for App Store Downloads (2026)
createTime: 2026/3/22 09:22:04
updateTime: 2026/10/01 17:30:00
permalink: /en/blog/freeappleid/
lang: en-US
translationOf: /blog/freeappleid/
tags:
  - Apple ID
  - shared Apple ID
  - U.S. Apple ID
  - Shadowrocket
  - iOS App Store
  - regional downloads
description: Shared Apple IDs for downloading region-limited App Store apps, with live account data and prominent device-lock, privacy, update, and availability warnings.
---

See the [shared account list and data timestamp](#shared-apple-id-pool) for the regions currently available. **Use shared accounts only inside the App Store, never in the device's Settings or iCloud.** A data update does not guarantee that an account will still work when you sign in.

> 💡 To manage accounts for several App Store regions, see [Asspp, a third-party Apple ID manager](/en/blog/asspp-download-guide/). It cannot guarantee verification-free access, stable connections, or continued account availability. Read the [project's security notice](https://github.com/Lakr233/Asspp#-special-notice) and use only a secondary account you control; its unofficial communication method may stop working without a fix.

<!-- more -->

::: danger Critical safety boundaries
1. **Device-lock risk:** **Never sign in to a shared account under Settings or iCloud.** Sign in only from the App Store profile screen. A malicious or compromised system-level account can expose an iPhone or iPad to remote lockout.
2. **Privacy risk:** Many people use each shared account. Never store photos, contacts, backups, or other personal data in it, and never attach a payment method or add funds.
3. **Availability is not guaranteed:** A shared account may be locked, disabled, or require two-factor authentication. These prompts alone do not establish a cross-region sign-in as the cause. Stop trying an inaccessible account and do not change another person's password or security settings; see the FAQ for the different alerts.
:::

<LinkCard title="Installed Shadowrocket but have no servers? Choose a compatible subscription" href="/en/posts/vpn/#ios-subscription" description="An Apple ID only downloads the app. Shadowrocket and Clash Mi still need compatible server subscriptions. Compare prices, formats, and risk records; start with a short plan." />

<LinkCard title="Clash Mi for iOS: Free Client Setup Guide" href="/en/blog/clashmi/" description="Install Clash Mi on iPhone or iPad, import a compatible node subscription, connect through TUN, and resolve common errors." />

## Who should and should not use a shared account?

Public Apple IDs offer temporary access to another App Store region but sacrifice reliability and account isolation.

- **Possible fit:** A user who needs a one-time or occasional download of a region-specific app, such as Shadowrocket, Clash Mi, TikTok, ChatGPT, or Potatso Lite, and will not make in-app purchases or rely on the shared account for long-term ownership.
- **Poor fit:** Anyone who depends heavily on apps from another region, needs reliable updates, or makes in-app purchases. Because a public account may be locked or rotated without notice, such users should create and secure their own Apple ID for the required region.

**Another account channel:** If you are comparing Apple ID products, you can also review <a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link" style="display:inline-flex;align-items:center;min-height:44px;padding:6px 12px;border:1px solid currentColor;border-radius:6px;font-weight:600;text-decoration:underline">View Apple ID purchase options</a>. The supplied product image lists Apple IDs, but we have not verified individual offers. Before buying, confirm that the store region offers your intended app, who controls the account, and how future verification works. An Apple ID does not necessarily include paid apps or their purchase rights. Prefer an account you create and manage yourself; never sign an untrusted account into device Settings or iCloud.

## Shared Apple ID pool

The interface below loads account data and its update timestamp, not a live sign-in test for each account. Regions, purchase histories, and availability can differ; an account may not own paid apps such as Shadowrocket. Do not change passwords, attach a payment method, or alter two-factor-authentication settings.

Another reference is the [Taozi ID Guide](https://www.taozi55.com/gongxiang/), whose page states that it refreshes every 60 minutes. You can check the original site directly; it is not the data source for the account pool below.

<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; padding: 10px 16px; background-color: var(--vp-c-bg-alt); border-radius: 8px;">
  <div style="color: var(--vp-c-text-2); font-size: 14px;">
    Updated: {{ updateTime || (loading ? 'Loading...' : 'No data timestamp available') }}
  </div>
  <button class="refresh-btn" @click="fetchData" :disabled="loading">
    <span v-if="loading">Refreshing...</span>
    <span v-else>Refresh</span>
  </button>
</div>

::: tip After downloading the app
**A shared Apple ID does not provide servers, and installing a client does not supply a network service.** If you came here to install Shadowrocket or Clash Mi, read the [iPhone subscription selection notes](/en/posts/vpn/#ios-subscription), then follow the [Shadowrocket](/en/article/z747kgjd/) or [Clash Mi](/en/blog/clashmi/) import guide. Keep using an existing compatible subscription; there is no need to buy another.
:::

<section class="account-options" aria-labelledby="account-options-title">
  <h3 id="account-options-title">Free Apple ID list and purchase options</h3>
  <p>Refresh the list below. If shared accounts are unavailable, <a href="https://support.apple.com/en-us/108647">follow Apple’s guide to create your own account</a> for long-term use.</p>
  <div class="official-store-region" style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0;">
    <label for="official-store-region">Official App Store region</label>
    <select id="official-store-region" v-model="officialStoreRegion" style="min-height:36px;padding:4px 8px;border:1px solid var(--vp-c-divider);border-radius:6px;background:var(--vp-c-bg);color:var(--vp-c-text-1);">
      <option value="us">United States</option>
      <option value="cn">China mainland</option>
      <option value="hk">Hong Kong</option>
      <option value="jp">Japan</option>
      <option value="kr">South Korea</option>
    </select>
    <a :href="'https://apps.apple.com/' + officialStoreRegion + '/iphone/today'">Open regional App Store</a>
  </div>
  <p v-if="!loading && !error && unavailableCount > 0" class="account-unavailable" role="status">Some free account entries are temporarily unavailable.</p>
  <a class="account-offer-link" href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" aria-label="View Apple ID purchase options — hxlacc.com">View Apple ID purchase options</a>
  <p class="account_warring">App Store only. Do not sign in to device Settings or iCloud.</p>
  <p class="account-offer-note">We may earn a commission on purchases through this link. Check region, app entitlement and account control; this is not our VIP service and availability is not guaranteed.</p>
</section>

<div ref="accountPool" class="account-pool" :aria-busy="loading">
  <div v-if="loading && !hasLoaded" class="account-loading" role="status">
    <div class="account-grid account-grid-skeleton" aria-hidden="true">
      <div v-for="slot in 2" :key="slot" class="account-skeleton-card"></div>
    </div>
    <p class="account-loading-label">Loading the latest account information...</p>
  </div>

  <p v-else-if="error" class="account-error" role="alert">{{ error }}</p>

  <p v-else-if="accounts.length === 0" class="account-loading-label" role="status">The list is currently empty. Try refreshing later; no account availability has been verified.</p>

  <div v-else-if="availableAccounts.length > 0" class="account-grid">
    <Card v-for="(acc, index) in availableAccounts" :key="index">
      <Badge :type="getBadgeType(acc.region)" :text="getRegionLabel(acc.region)" />
      <span class="account_warring">App Store only. Signing in under Settings can lock the device.</span>
      <br><br>
      Account <code>{{ acc.email }}</code>
      <br><br>
      Password <Plot trigger="click" effect="blur"><code>{{ acc.password }}</code></Plot>
      <br><br>
      <button class="copy-btn" @click="copy(acc.email, acc, 'email')">
          {{ acc.copiedEmail ? 'Copied' : 'Copy account' }}
      </button>
      <button class="copy-btn" @click="copy(acc.password, acc, 'password')">
          {{ acc.copiedPassword ? 'Copied' : 'Copy password' }}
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
  padding: 4px 12px;
  font-size: 13px;
  border: 1px solid var(--vp-c-gutter);
  background-color: transparent;
  color: var(--vp-c-text-2);
  border-radius: 4px;
  transition: all 0.3s ease;
}

.copy-btn:hover {
  border-color: var(--vp-c-brand);
  color: var(--vp-c-brand);
  background-color: var(--vp-c-bg-soft);
}

.refresh-btn {
  cursor: pointer;
  padding: 4px 12px;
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

## Frequently asked questions

### Why does a free U.S. Apple ID say it is locked?

A lockout alert alone does not establish cross-region sign-ins as the cause. [Apple distinguishes several alerts](https://support.apple.com/en-us/102640):

- **Locked or disabled for security reasons:** Repeated incorrect passwords or account details can cause this; the owner needs to reset the password
- **Locked or inactive account:** The owner can try requesting access, with no guaranteed outcome
- **Disabled Media & Purchases account:** The owner can request reactivation as directed by the alert

Recovery applies only to an account you own. Stop trying an inaccessible shared account; do not reset another person's password or change security settings. Label colors identify regions, not a successful sign-in test. Refreshing the list does not verify account availability. Use an Apple Account you own for continued use.

### How do I update an app downloaded with a shared Apple ID?

The App Store may require the Apple ID that originally obtained the app before installing an update. If Clash Mi or another region-limited app was downloaded with one of these accounts, the same account may be required later. Because accounts in this pool rotate frequently, it may no longer be available.

Do not immediately delete the old app to obtain an update. **Export subscriptions, settings, and other local data first, and confirm that the replacement account can download the app.** A paid app may require another purchase. For continued use, follow [Apple's account-creation guide](https://support.apple.com/en-us/108647) and manage your own purchase history and account security.

### What if I accidentally signed into a shared account in Settings?

If the device is still usable, follow [Apple's sign-out guide](https://support.apple.com/en-us/104958) and choose “Sign Out But Don't Erase” if offered; if Sign Out is unavailable due to restrictions, see [Apple's Screen Time troubleshooting](https://support.apple.com/en-us/101973). If asked for someone else's account password, stop—do not reset their account or erase the device in an attempt to fix it. Only if your own device explicitly shows Activation Lock should you use proof of purchase to [request help from Apple](https://support.apple.com/en-us/108934); removal is not guaranteed.

## Related tools

<LinkCard title="Asspp: Multiple Accounts, Regions, and Limitations" href="/en/blog/asspp-download-guide/" description="Explore third-party account management, IPA downloads, and older app versions. Use a secondary account you control; verification-free access, stable connections, and account availability are not guaranteed, and the communication method may stop working." />

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const officialStoreRegion = ref('us')

// Only these two account-field placeholders are offers, never account credentials.
const isAccountOfferStatus = (value) => typeof value === 'string' &&
  /^(?:该地区账号不足|请购买VIP通道获取)$/.test(value.normalize('NFKC').replace(/\s+/g, '').toUpperCase())

const accounts = ref([])
const availableAccounts = computed(() => accounts.value.filter(acc => !isAccountOfferStatus(acc.email)))
const unavailableCount = computed(() => accounts.value.length - availableAccounts.value.length)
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

const getRegionLabel = (region) => {
  const labels = [
    ['美国', 'United States'],
    ['美区', 'United States'],
    ['日本', 'Japan'],
    ['日区', 'Japan'],
    ['韩国', 'South Korea'],
    ['韩区', 'South Korea'],
    ['香港', 'Hong Kong'],
    ['港区', 'Hong Kong'],
    ['台湾', 'Taiwan'],
    ['台区', 'Taiwan'],
    ['中国', 'Mainland China'],
    ['国区', 'Mainland China'],
  ]
  const match = labels.find(([key]) => region.includes(key))
  return match ? match[1] : region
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
    if (!res.ok) throw new Error('Network request failed')
    const data = await res.json()
    if (!Array.isArray(data?.accounts) || !data.accounts.every(acc =>
      acc && typeof acc === 'object' && !Array.isArray(acc) && ['region', 'email', 'password'].every(key => typeof acc[key] === 'string')
    ) || (data.updated_at != null && typeof data.updated_at !== 'string')) throw new Error('Invalid account list response')
    if (disposed || activeController !== controller) return
    accounts.value = (data.accounts || []).map(acc => ({
        ...acc,
        copiedEmail: false,
        copiedPassword: false
    }))
    updateTime.value = data.updated_at || ''
  } catch (e) {
    if (disposed || activeController !== controller) return
    console.error(e)
    error.value = e?.name === 'AbortError' ? 'The request timed out. Check your connection and refresh.' : 'Could not load accounts. Refresh and try again later.'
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

      setTimeout(() => {
        if (type === 'email') acc.copiedEmail = false;
        if (type === 'password') acc.copiedPassword = false;
      }, 2000);
  };

  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(err => {
      console.error('Copy failed: ', err);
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
      console.error('Copy failed: ', err);
      alert('Copy failed. Copy the value manually.')
  }
  document.body.removeChild(textarea);
}
</script>
