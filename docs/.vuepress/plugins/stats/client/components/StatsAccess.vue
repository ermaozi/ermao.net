<template>
  <StatsPage v-if="phase === 'ready'" @expired="expire" @logout="logout" />
  <section v-else class="stats-access" aria-labelledby="stats-access-title">
    <div class="gate-card">
      <div class="gate-heading">
        <span class="feather" aria-hidden="true" />
        <h1 id="stats-access-title">{{ t('二毛博客访问统计', 'Ermao Blog Traffic') }}</h1>
      </div>
      <form v-if="phase === 'login'" method="post" autocomplete="off" @submit.prevent="login">
        <label for="stats-key">{{ t('访问密钥', 'Access key') }}</label>
        <div class="key-field">
          <input id="stats-key" ref="keyField" v-model="key" :type="show ? 'text' : 'password'"
            :placeholder="t('输入密钥', 'Enter your key')" :disabled="busy" maxlength="1024"
            autocapitalize="off" spellcheck="false" autocomplete="off" required />
          <button type="button" :aria-label="show ? t('隐藏密钥', 'Hide key') : t('显示密钥', 'Show key')"
            :aria-pressed="show" @click="show = !show">
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
              <path v-if="show" d="m3 3 18 18" />
            </svg>
          </button>
        </div>
        <StatsChallenge :key="attempt" :site-key="siteKey" :english="english" @token="token = $event" />
        <p v-if="message" class="gate-alert" role="alert">{{ message }}</p>
        <button type="submit" class="primary" :disabled="busy || !key || !token">
          {{ busy ? t('正在验证…', 'Verifying…') : t('查看统计', 'View report') }}
        </button>
        <p class="gate-note">{{ t('本机保持登录，更换密钥后需重新验证。', 'Stay signed in on this browser. A new key requires a new login.') }}</p>
      </form>
      <template v-else-if="phase === 'error' || phase === 'logout-error'">
        <p role="alert">{{ message }}</p>
        <button type="button" class="primary" @click="phase === 'logout-error' ? logout() : check()">
          {{ phase === 'logout-error' ? t('重试退出', 'Retry sign out') : t('重试', 'Retry') }}
        </button>
      </template>
      <p v-else role="status">{{ phase === 'logout' ? t('正在退出…', 'Signing out…') : t('正在检查登录状态…', 'Checking your session…') }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLang } from 'vuepress/client'
import StatsChallenge from './StatsChallenge.vue'

const StatsPage = defineAsyncComponent(() => import('./StatsPage.vue'))
const lang = useLang()
const english = computed(() => String(lang.value).toLowerCase().startsWith('en'))
const t = (zh, en) => english.value ? en : zh
const phase = ref('checking')
const key = ref('')
const show = ref(false)
const keyField = ref(null)
const siteKey = ref('')
const token = ref('')
const attempt = ref(0)
const busy = ref(false)
const message = ref('')
let active, timer, channel

async function call(endpoint, body, controller) {
  const timeout = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch('/stats/api/' + endpoint, {
      credentials: 'same-origin', cache: 'no-store', redirect: 'manual', signal: controller.signal,
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
    const data = response.headers.get('Content-Type')?.includes('application/json') ? await response.json() : {}
    return { status: response.status, data }
  } finally { clearTimeout(timeout) }
}

function begin() {
  active?.abort()
  active = new AbortController()
  return active
}

function unavailable() {
  phase.value = 'error'
  message.value = t('暂时无法验证登录状态，请稍后重试。', 'Unable to verify your session. Try again in a moment.')
}

async function check(reason = '') {
  const controller = begin()
  if (phase.value !== 'ready') phase.value = 'checking'
  try {
    const { status, data } = await call('session', null, controller)
    if (active !== controller) return
    if (status === 204 && reason === 'denied') {
      // A proxy may permit the session check while still blocking the report.
      // Do not remount a failing report in a tight loop.
      phase.value = 'error'
      message.value = t('已登录，但无法访问报表。请稍后重试。', 'Signed in, but the report is unavailable. Please retry.')
    } else if (status === 204) {
      phase.value = 'ready'
    } else if (status === 401 && data.siteKey) {
      siteKey.value = data.siteKey
      message.value = reason === 'login' ? t('登录未保存，请允许本站使用 Cookie 后重试。', 'Allow cookies for this site and try again.') : ''
      token.value = ''
      phase.value = 'login'
    } else { unavailable() }
  } catch {
    if (active === controller) unavailable()
  } finally {
    if (active === controller) active = null
  }
}

async function login() {
  if (busy.value || !token.value || !key.value) return
  busy.value = true
  message.value = ''
  const controller = begin()
  try {
    const pending = call('login', { key: key.value, turnstileToken: token.value }, controller)
    key.value = token.value = ''
    show.value = false
    const { status, data } = await pending
    if (active !== controller) return
    if (status === 204) return check('login')
    if (data.code === 'invalid_key') message.value = t('密钥不正确，请重新输入。', 'Incorrect key. Try again.')
    else if (status === 429) message.value = t('尝试过于频繁，请一分钟后再试。', 'Too many attempts. Wait a minute and try again.')
    else if (status === 403 || status === 400) message.value = t('请重新完成人机验证。', 'Complete the security check again.')
    else unavailable()
  } catch {
    if (active === controller) unavailable()
  } finally {
    busy.value = false
    if (active === controller) {
      active = null
      // Each Turnstile token is single-use, even when the access key was wrong.
      token.value = ''
      attempt.value++
      keyField.value?.focus()
    }
  }
}

function expire() {
  phase.value = 'checking'
  check('denied')
}

async function logout() {
  phase.value = 'logout'
  const controller = begin()
  try {
    const { status } = await call('logout', {}, controller)
    if (active !== controller) return
    if (status !== 204) throw new Error()
    channel?.postMessage('logout')
    return check()
  } catch {
    if (active !== controller) return
    active = null
    phase.value = 'logout-error'
    message.value = t('未能清除登录状态，请重试退出。', 'Could not clear your session. Retry signing out.')
  }
}

function recheck() {
  if (!document.hidden && phase.value === 'ready' && !active) check()
}

onMounted(() => {
  check()
  timer = window.setInterval(recheck, 60000)
  document.addEventListener('visibilitychange', recheck)
  window.addEventListener('pageshow', recheck)
  if (window.BroadcastChannel) {
    channel = new BroadcastChannel('ermao-stats')
    channel.onmessage = event => { if (event.data === 'logout' && phase.value === 'ready') expire() }
  }
})
onBeforeUnmount(() => {
  active?.abort()
  active = null
  key.value = token.value = ''
  window.clearInterval(timer)
  channel?.close()
  document.removeEventListener('visibilitychange', recheck)
  window.removeEventListener('pageshow', recheck)
})
</script>

<style>
/* Share the blog's Plume palette on both sides of the login. */
.theme-plume:has(.stats-access, .stats-overview) {
  --report-ink: var(--vp-c-text-1);
  --report-accent: #336f87;
  --report-on-accent: white;
  --report-tint: color-mix(in srgb, var(--vp-c-brand-1) 12%, var(--vp-c-bg));
  background: var(--vp-c-bg-alt);
}
html[data-theme="dark"] .theme-plume:has(.stats-access, .stats-overview) {
  --report-accent: var(--vp-c-brand-1);
  --report-on-accent: var(--vp-c-bg-alt);
}
.theme-plume #VPContent:has(.stats-access, .stats-overview) { background: var(--vp-c-bg-alt); }
.theme-plume:not(:has(> .vp-local-nav)) > #VPContent:has(.vp-doc-container .stats-access) { margin-top: 0; }
.vp-doc-container:has(.stats-access, .stats-overview) .vp-doc-footer,
.vp-doc-container:has(.stats-access) :is(.vp-doc-title, .vp-doc-meta) { display: none; }
.vp-doc-container.is-posts:not(.has-aside):not(.has-sidebar):has(.stats-access) > .container::after { content: none; }
.vp-doc-container:has(.stats-access) > .container > .content { padding: 0; min-width: 0; }
.vp-doc-container:has(.stats-access) .vp-doc { padding-inline: 0; }
@media (max-width: 719px) {
  .vp-doc-container:has(.stats-access) { padding-inline: 14px; }
}
</style>

<style scoped>
.stats-access {
  --gate-muted: var(--vp-c-text-2);
  --gate-line: var(--vp-c-divider);
  --gate-error: #bb3049;
  color: var(--report-ink);
  display: grid;
  place-items: center;
  min-height: min(72vh, 740px);
  padding-block: 24px;
  grid-template-columns: minmax(0, 1fr);
}
html[data-theme="dark"] .stats-access {
  --gate-error: #ff93a4;
}
.gate-card {
  box-sizing: border-box;
  width: min(420px, 100%);
  padding: clamp(18px, 4vw, 34px);
  border-radius: 12px;
  border: 1px solid var(--gate-line);
  background: var(--vp-c-bg);
  box-shadow: var(--vp-shadow-2);
}
.gate-heading { display: flex; align-items: center; gap: 12px; margin-block-end: 24px; }
.feather { width: 32px; height: 32px; background: var(--report-accent); mask: url('/img/logo.svg') center / contain no-repeat; }
.gate-heading h1 { color: inherit; margin: 0; padding: 0; font-size: 22px; line-height: 1.4; font-weight: 680; }
.stats-access label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 7px; }
.key-field { display: flex; border: 1px solid var(--gate-line); border-radius: 10px; margin-bottom: 16px; }
.key-field:focus-within { border-color: var(--report-accent); box-shadow: 0 0 0 3px var(--report-tint); }
.key-field input { color: inherit; background: transparent; min-width: 0; flex: 1; font-size: 16px; padding: 11px 14px; line-height: 24px; outline: none; }
.key-field button { width: 44px; display: grid; place-items: center; color: var(--gate-muted); }
.stats-access button { cursor: pointer; }
.stats-access .primary {
  width: 100%; margin-top: 20px; font-size: 16px; font-weight: 600; padding: 11px 16px;
  border-radius: 10px; color: var(--report-on-accent); background: var(--report-accent); line-height: 24px;
}
.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--report-accent) 87%, var(--report-ink)); }
.primary:disabled { background: var(--report-tint); color: var(--report-accent); cursor: not-allowed; }
.gate-card p { margin: 14px 0 0; font-size: 14px; line-height: 1.6; color: var(--gate-muted); }
.gate-card .gate-note { font-size: 13px; text-align: center; }
.gate-card .gate-alert { color: var(--gate-error); }
</style>
