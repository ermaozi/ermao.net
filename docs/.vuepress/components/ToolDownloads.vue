<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { devices, tools, channels, type Device } from '../data/tool-guide'

const device = ref<Device | ''>('')
const list = computed(() => tools.filter(item => !device.value || item.platforms.includes(device.value)))
const active = ref<string>()
const ready = ref(false)
onMounted(() => { ready.value = true })
const options = ['' as const, ...devices]
const symbols = {
  '': 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  Windows: 'M2 5l8-1.2v7.4H2zm9.5-1.45L22 2v9.2H11.5zM2 12.7h8v7.5L2 19zm9.5 0H22V22l-10.5-1.55z',
  macOS: 'M17.2 12.9c0-2.1 1.7-3.7 2.6-4.2a5.65 5.65 0 0 0-4.5-2.35c-1.48-.1-2.89.88-3.65.88-.78 0-1.98-.81-3.23-.78-2.35 0-4.76 1.9-5.1 5.1-.37 3.76 1.95 8.2 3.8 9.78 1.74 1.5 2.7.03 4.7.03 2 0 3.1 1.43 4.74.03 1.12-.91 2.53-3.04 3.12-4.66-1.5-.79-2.48-2.13-2.48-3.83zM16.23 1.6c-2.6.21-4.58 2.26-4.45 4.56 2.25.17 4.47-1.84 4.45-4.56z',
  Android: 'M2 17a10 10 0 0 1 5-8l-2-3.5a.62.62 0 0 1 1.08-.62L8.2 8.46a10.7 10.7 0 0 1 7.6 0l2.12-3.58A.62.62 0 0 1 19 5.5L17 9a10 10 0 0 1 5 8zm5.55-2.7a1.05 1.05 0 1 0 0-2.1 1.05 1.05 0 1 0 0 2.1zm8.9 0a1.05 1.05 0 1 0 0-2.1 1.05 1.05 0 1 0 0 2.1z',
  'iPhone / iPad': 'M8 1h8a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3zm0 2a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1zm2 15h4v1.5h-4z',
  Linux: 'M2 4h20v16H2zm2 2v12h16V6zm3.4 2 3.8 4-3.8 4L6 14.6 8.5 12 6 9.4zm4.6 6h5v2h-5z',
}
</script>

<template>
  <section class="tool-shelf" aria-label="客户端下载和使用方法">
    <div class="platforms" role="group" aria-label="按设备筛选">
      <button v-for="os in options" :key="os" type="button" :aria-pressed="device === os" :disabled="!ready" @click="device = os; active = undefined">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" :d="symbols[os]" /></svg>
        {{ os || '全部' }}
      </button>
      <span role="status">{{ list.length }} 款</span>
    </div>

    <div class="tool-cards">
      <template v-for="tool in list" :key="tool.id">
        <article :id="'tool-' + tool.id" class="tool-card" :aria-label="tool.name" :class="{ expanded: active === tool.id }">
          <div class="tool-identity">
            <img :src="'/img/fanqiang-tools/' + tool.icon" alt="" width="46" height="46" class="no-view" data-no-viewer>
            <div>
              <strong>{{ tool.name }}</strong>
              <span>{{ tool.platforms.length === devices.length ? 'Windows · macOS · Linux · Android · iOS' : tool.platforms.join(' · ') }}</span>
            </div>
          </div>
          <p class="tool-intro">{{ tool.intro }}</p>
          <div class="builds">
            <div v-for="build in channels(tool.id, device)" :key="build.label" class="tool-build">
              <div>
                <a class="release" :href="build.href" :aria-label="tool.name + ' ' + build.label + ' ' + build.version + ' 版本信息'" target="_blank" rel="noopener noreferrer">
                  {{ build.version.startsWith('v') ? build.version : 'v' + build.version }}
                </a>
                <time :datetime="build.publishedAt" :title="build.published" :aria-label="build.published + ' 更新'">{{ build.date }} 更新</time>
              </div>
              <a :href="build.href" class="download" :aria-label="tool.name + ' ' + build.label + ' 官方下载'" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 12v4h14v-4" /></svg>
                {{ build.label === 'App Store' ? 'App Store' : 'GitHub 下载' }}
              </a>
            </div>
          </div>
          <div class="tool-help">
            <button v-if="ready" type="button" class="how"
              :aria-label="tool.name + ' 使用方法'" :aria-expanded="active === tool.id"
              :aria-controls="'steps-' + tool.id" @click="active = active === tool.id ? undefined : tool.id">
              使用方法
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
            </button>
            <details v-else>
              <summary :aria-label="tool.name + ' 使用方法'">
                使用方法
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
              </summary>
              <ol><li v-for="step in tool.steps" :key="step">{{ step }}</li></ol>
            </details>
            <a class="guide-link" :href="tool.guide[1]" :aria-label="tool.name + ' ' + tool.guide[0]">
              {{ tool.guide[0] }}
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9" /></svg>
            </a>
          </div>
        </article>
        <section v-if="ready" v-show="active === tool.id" :id="'steps-' + tool.id"
          class="tool-steps" :aria-label="tool.name + ' 使用方法'">
          <strong>{{ tool.name }} 怎么用</strong>
          <ol><li v-for="step in tool.steps" :key="step">{{ step }}</li></ol>
        </section>
      </template>
    </div>
  </section>
</template>

<style scoped>
.tool-shelf {
  container-type: inline-size;
  --accent: var(--reader-ink);
  --line: var(--reader-rule);
  --hint: var(--reader-muted);
  --soft: var(--reader-wash);
  margin: .8rem 0 1.15rem;
}
.tool-shelf a { text-decoration: none; }
.tool-shelf a::after { display: none !important; }
.tool-shelf svg { flex: none; width: 17px; height: 17px; }
.tool-card svg { stroke-width: 1.75; stroke: currentColor; fill: none; stroke-linecap: round; stroke-linejoin: round; }
.platforms, .platforms button, .tool-identity, .tool-build, .tool-card a, .tool-card :is(summary,.how) {
  display: flex; align-items: center;
}
.platforms { flex-wrap: wrap; gap: 6px; margin: 0 0 15px; }
.platforms button, .tool-card a, .tool-card :is(summary,.how) { gap: 5px; line-height: 1.35; font-weight: 550; }
.platforms button {
  font-family: inherit; font-size: 14px; color: var(--hint); border-radius: 8px;
  padding: 0 11px; justify-content: center; min-height: 38px;
  background: var(--reader-paper); border: 1px solid transparent;
  cursor: pointer;
}
.platforms button:hover { color: var(--accent); border-color: var(--accent); }
.platforms button[aria-pressed=true] { background: var(--accent); color: var(--vp-c-bg); }
.platforms span { margin-left: auto; color: var(--hint); font-size: 13px; }
.tool-cards { display: grid; grid-auto-flow: row dense; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px; }
.tool-card {
  scroll-margin-top: calc(var(--vp-nav-height, 64px) + 16px);
  min-width: 0; display: flex; flex-direction: column; padding: 18px 18px 0;
  background: var(--vp-c-bg); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 2px 5px rgb(25 45 64 / 4%);
}
.tool-card.expanded, .tool-card:has(details[open]) { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); }
.tool-card:nth-last-child(1 of article):nth-child(odd of article) { grid-column: 1 / -1; }
.tool-identity { gap: 12px; }
.tool-identity img {
  width: 46px; height: 46px; object-fit: contain; margin: 0; border-radius: 11px; flex: none;
  cursor: default;
}
.tool-identity strong { font-size: 18px; line-height: 1.35; color: var(--vp-c-text-1); letter-spacing: -.02em; font-weight: 680; }
.tool-identity span, .tool-build time { display: block; color: var(--hint); font-size: 12.5px; line-height: 1.55; }
.tool-identity span { margin-top: 2px; }
.tool-card p.tool-intro { margin: 10px 0 12px; font-size: 14.5px; line-height: 1.7; color: var(--vp-c-text-1); }
.builds { margin-top: auto; }

.tool-build { justify-content: space-between; gap: 5px 10px; flex-wrap: wrap; }
.tool-build + .tool-build { margin-top: 10px; }
.tool-build a.release { color: var(--accent); font-size: 14px; font-weight: 640; width: fit-content; }
.tool-build time { font-variant-numeric: tabular-nums; }
.tool-build a.download {
  justify-content: center; background: var(--soft); color: var(--accent); min-height: 38px;
  padding: 0 12px; min-width: 116px; border-radius: 8px; font-size: 14px;
}
.tool-build a.download:hover { background: var(--accent); color: var(--vp-c-bg); }
.tool-help { position: relative; border-top: 1px solid var(--line); margin-top: 13px; }
.tool-shelf .tool-help details { margin: 0 !important; border: 0; padding: 0; background: none; }
.tool-help :is(summary,.how), .tool-help a.guide-link {
  font-family: inherit; font-size: 14px; color: var(--hint); cursor: pointer; min-height: 45px; width: fit-content; padding: 0; margin: 0;
}
.tool-help :is(summary,.how) { list-style: none; }
.tool-help :is(summary,.how)::-webkit-details-marker { display: none; }
.tool-help a.guide-link { position: absolute; right: 0; top: 0; color: var(--accent); gap: 1px; }
.tool-help :is(summary,.how):hover, .expanded .how, .tool-help details[open] summary { color: var(--accent); }
.expanded .how svg, .tool-help details[open] summary svg { transform: rotate(180deg); }
.tool-help a:hover, .tool-build .release:hover { text-decoration: underline; text-underline-offset: 3px; }
.tool-help ol { padding: 0 0 0 1.45em; margin: 0 0 16px; font-size: 14px; }
.tool-help li { line-height: 1.75; margin: 0; padding-left: .2em; }
.tool-help li::marker { color: var(--accent); font-weight: 650; }
.tool-help li + li { margin-top: 6px; }
.tool-steps {
  grid-column: 1 / -1; background: var(--soft); border-radius: 12px; margin: -3px 0 0;
  padding: 16px 19px; color: var(--vp-c-text-1); font-size: 15px;
}
.tool-steps strong { color: var(--accent); font-size: 16px; }
.tool-shelf .tool-steps ol { margin: 8px 0 0; padding-left: 1.5em; line-height: 1.75; }
.tool-steps li { padding-left: .15em; }
.tool-steps li + li { margin-top: 5px; }
.tool-steps li::marker { font-weight: 650; color: var(--accent); }
@media (scripting: none) { .platforms { display: none; } }
@container (max-width: 745px) {
  .platforms button { font-size: 13px; padding: 0 7px; }
  .platforms span { display: none; }
  .tool-card { padding: 15px 14px 0; }
  .tool-identity strong { font-size: 17px; }
}
@container (max-width: 625px) {
  .tool-cards { grid-template-columns: minmax(0,1fr); gap: 12px; }
  .platforms { display: grid; grid-template-columns: 1fr 1.36fr 1fr; }
  .platforms button { font-size: 14px; padding: 0 2px; min-height: 40px; gap: 4px; }
  .tool-build a.download { min-height: 42px; }
  .tool-card p.tool-intro { font-size: 15px; }
  .tool-help ol { font-size: 15px; }
}
@container (max-width: 330px) {
  .platforms svg { display: none; }
  .tool-identity { gap: 8px; }
  .tool-identity strong { font-size: 16px; }
  .tool-identity img { width: 38px; height: 38px; }
  .tool-build a.download { min-width: 104px; padding: 0 7px; }
}
</style>
