<script setup lang="ts">
import { computed } from 'vue'
import { tools, channels } from '../data/tool-guide'

const props = defineProps<{ tool: typeof tools[number]['id'] }>()
const client = computed(() => tools.find(item => item.id === props.tool))
const builds = computed(() => channels(props.tool, ''))
</script>

<template>
  <aside v-if="client" class="client-strip" :aria-label="client.name + ' 官方下载'">
    <div class="client-links">
      <div class="client-name">
        <img :src="'/img/fanqiang-tools/' + client.icon" width="44" height="44" alt="" class="no-view" data-no-viewer>
        <div>
          <strong>{{ client.name }}</strong>
          <a :href="'/article/fanqiang-tools/#tool-' + client.id">查看其他客户端</a>
        </div>
      </div>
      <div class="channels">
        <div v-for="build in builds" :key="build.label" class="channel">
          <div>
            <a class="version" :href="build.href" target="_blank" rel="noopener noreferrer"
              :aria-label="client.name + ' ' + build.label + ' ' + build.version + ' 发布说明'">
              {{ build.version.startsWith('v') ? build.version : 'v' + build.version }}
            </a>
            <time :datetime="build.publishedAt" :title="build.published" :aria-label="build.published + ' 更新'">{{ build.date }} 更新</time>
          </div>
          <a class="get-client" :href="build.href" target="_blank" rel="noopener noreferrer"
            :aria-label="client.name + ' ' + build.label + ' 官方下载'">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 12v4h14v-4" /></svg>
            {{ build.label === 'App Store' ? 'App Store' : 'GitHub 下载' }}
          </a>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.client-strip { margin: 1.1rem 0 1.4rem; container-type: inline-size; }
.client-links, .client-name, .channel, .client-links .get-client {
  display: flex;
  align-items: center;
  gap: 12px;
}
.client-links {
  justify-content: space-between;
  border: 1px solid var(--reader-rule);
  border-radius: 14px;
  padding: 14px 18px;
  line-height: 1.5;
  font-size: 14px;
  color: var(--reader-muted);
}
.client-links a { color: var(--reader-ink); text-decoration: none; }
.client-links a:hover { text-decoration: underline; text-underline-offset: 3px; }
.client-links a::after { display: none !important; }
.client-name img { margin: 0; width: 44px; height: 44px; object-fit: contain; border-radius: 10px; cursor: default; }
.client-name strong { display: block; font-size: 17px; color: var(--vp-c-text-1); line-height: 1.35; }
.client-name a { display: inline-block; font-size: 13px; margin-top: 3px; }
.channels { display: grid; gap: 10px; }
.channel { gap: 16px; justify-content: space-between; font-variant-numeric: tabular-nums; }
.channel .version { font-weight: 600; }
.channel time { display: block; font-size: 12px; }
.client-links .get-client {
  gap: 6px; min-height: 40px; min-width: 118px; padding: 0 10px; justify-content: center;
  font-weight: 600; border-radius: 9px; background: var(--reader-wash);
}
.client-links .get-client:hover { text-decoration: none; color: var(--vp-c-bg); background: var(--reader-ink); }
.get-client svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
@container (min-width: 700px) {
  .channels { grid-auto-flow: column; gap: 20px; }
  .channel { gap: 10px; }
}
@media (max-width: 560px) {
  :global(.reader-page .vp-doc .client-strip ~ table :is(td, th):first-child) { min-width: 6.4em; }
  :global(.reader-page .vp-doc .client-strip ~ h2) { text-wrap: balance; }
}
@container (max-width: 554px) {
  .client-links { display: grid; grid-template-columns: minmax(0,1fr); padding: 14px; }
  .channels { padding-top: 12px; border-top: 1px solid var(--reader-rule); }
  .channel { gap: 8px; flex-wrap: wrap; }
  .client-links .get-client { min-width: 108px; padding: 0 7px; }
}
</style>
