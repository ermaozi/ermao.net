<template>
  <div ref="slot" class="stats-challenge" :aria-busy="waiting" />
  <div v-if="failed" class="challenge-error" role="alert">
    {{ english ? 'Could not load the security check.' : '人机验证加载失败。' }}
    <button type="button" @click="start">{{ english ? 'Try again' : '重新加载' }}</button>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ siteKey: { type: String, required: true }, english: Boolean })
const emit = defineEmits(['token'])
const slot = ref(null)
const waiting = ref(true)
const failed = ref(false)
const src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let widget, script, timer, observer, theme
const currentTheme = () => document.documentElement.dataset.theme === 'dark'
  || document.documentElement.classList.contains('dark') ? 'dark' : 'light'

function cleanup() {
  clearTimeout(timer)
  if (script) {
    script.removeEventListener('load', render)
    script.removeEventListener('error', fail)
    script = null
  }
  if (widget != null) window.turnstile?.remove(widget)
  widget = null
}

function fail() {
  clearTimeout(timer)
  failed.value = true
  waiting.value = false
  emit('token', '')
  return true
}

function render() {
  clearTimeout(timer)
  if (!slot.value || failed.value) return
  if (!window.turnstile) return fail()
  const reset = () => {
    emit('token', '')
    if (widget != null) window.turnstile.reset(widget)
  }
  try {
    widget = window.turnstile.render(slot.value, {
      sitekey: props.siteKey, action: 'stats_login',
      theme,
      size: slot.value.clientWidth < 300 ? 'compact' : 'flexible',
      language: props.english ? 'en' : 'zh-cn',
      'response-field': false, retry: 'never',
      'refresh-expired': 'manual', 'refresh-timeout': 'manual',
      callback: token => { if (!failed.value) emit('token', token) },
      'expired-callback': reset, 'timeout-callback': reset, 'error-callback': fail,
    })
    waiting.value = false
  } catch { fail() }
}

async function start() {
  if (failed.value && !window.turnstile) script?.remove()
  cleanup()
  emit('token', '')
  theme = currentTheme()
  failed.value = false
  waiting.value = true
  await nextTick()
  if (!slot.value) return
  if (window.turnstile) return render()
  // The board may already have loaded the explicit renderer in this SPA.
  script = document.querySelector('script[src="' + src + '"]')
  if (!script) {
    script = document.createElement('script')
    script.src = src
    script.async = true
    document.head.append(script)
  }
  script.addEventListener('load', render)
  script.addEventListener('error', fail)
  timer = setTimeout(fail, 15000)
}

onMounted(() => {
  start()
  observer = new MutationObserver(() => {
    if (theme !== currentTheme()) start()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cleanup()
})
</script>

<style scoped>
.stats-challenge { min-height: 65px; width: 100%; line-height: 0; }
.stats-challenge:has(+ .challenge-error) { display: none; }
.challenge-error { font-size: 14px; color: var(--gate-muted); }
.challenge-error button { color: var(--report-accent); text-decoration: underline; }
</style>
