<!-- Adapted from VuePress Theme Plume 1.0.0-rc.187 VPFriendsItem.vue.
The MIT License (MIT)

Copyright (C) 2021 - PRESENT by pengzhanbo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
-->
<script lang="ts" setup>
import type { FriendsItem } from 'vuepress-theme-plume/shared'
import VPLink from '@theme/VPLink.vue'
import { isPlainObject } from '@vuepress/helper/client'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { withBase } from 'vuepress/client'
import { friendAvatarCandidates } from '../utils/friend-avatar-fallback.js'
import { useDarkMode } from 'vuepress-theme-plume/composables'
import VPSocialLinks from 'vuepress-theme-plume/components/VPSocialLinks.vue'

const { friend } = defineProps<{
  friend: FriendsItem
}>()

const placeholder = withBase('/images/friend-avatar-placeholder.svg')
const avatar = ref<HTMLImageElement>()
const avatarSrc = ref(friend.avatar || placeholder)
const avatarHidden = ref(false)
let attempted = new Set<string>()

function resetAvatar() {
  attempted = new Set()
  avatarHidden.value = false
  avatarSrc.value = friend.avatar || placeholder
}

function recoverAvatar(event?: Event) {
  const image = avatar.value
  if (!image || (event && event.currentTarget !== image) || image.naturalWidth > 0) return
  if (!event && !image.complete) return
  // Ignore a late event from a previous source while Vue is updating the node.
  const current = new URL(avatarSrc.value, document.baseURI).href
  if (current !== image.src) return
  attempted.add(current)
  const localFallback = new URL(placeholder, document.baseURI).href
  const candidates = [...friendAvatarCandidates(friend.link, document.baseURI), localFallback]
  const next = candidates.find(url => !attempted.has(url))
  if (next) {
    avatarSrc.value = next
  } else {
    avatarHidden.value = true
  }
}

onMounted(() => {
  // SSR images may have failed before hydration; handle that case too.
  recoverAvatar()
})
watch(() => [friend.avatar, friend.link], async () => {
  resetAvatar()
  await nextTick()
  recoverAvatar()
})

const isDark = useDarkMode()

function getStyle(name: string, color?: string | { light: string, dark: string }) {
  if (!color)
    return {}
  const value = isPlainObject(color) ? isDark.value ? color.dark : color.light : color
  return value ? { [name]: value } : {}
}

const friendStyle = computed(() => {
  return {
    ...getStyle('--vp-friends-text-color', friend.color),
    ...getStyle('--vp-friends-bg-color', friend.backgroundColor),
    ...getStyle('--vp-friends-name-color', friend.nameColor),
  }
})
</script>

<template>
  <div
    class="vp-friend" :style="friendStyle" :class="{
      'only-title': !friend.desc && !friend.socials?.length && !friend.location && !friend.organization,
      'no-desc': !friend.desc,
    }"
  >
    <div class="avatar">
      <img :key="avatarSrc" ref="avatar" :src="avatarSrc" :alt="friend.name" :style="{ visibility: avatarHidden ? 'hidden' : undefined }" @error="recoverAvatar">
    </div>

    <div class="content">
      <VPLink class="title" :href="friend.link" no-icon :text="friend.name" />
      <p v-if="friend.location" class="location">
        <span class="vpi-location" />
        <span>{{ friend.location }}</span>
      </p>
      <p v-if="friend.organization" class="organization">
        <span class="vpi-organization" />
        <span>{{ friend.organization }}</span>
      </p>
      <p v-if="friend.desc" class="desc" :class="{ offset: friend.location && friend.organization }">
        {{ friend.desc }}
      </p>
      <VPSocialLinks v-if="friend.socials" :links="friend.socials" />
    </div>
  </div>
</template>

<style scoped>
.vp-friend {
  position: relative;
  min-width: 0;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  margin-bottom: 8px;
  background-color: var(--vp-friends-bg-color);
  border-radius: 6px;
  box-shadow: 0 0 0 transparent;
  transition: all var(--vp-t-color);
}

.vp-friend:hover {
  box-shadow: var(--vp-shadow-2);
}

.avatar {
  flex: 0 0 88px;
  width: 88px;
  height: 88px;
  overflow: hidden;
  background-color: var(--vp-c-default-soft);
  border-radius: 100%;
}

.avatar img {
  width: 100%;
  height: 100%;

  object-fit: cover;
  object-position: top;
}

.content {
  flex: 1 2;
  min-width: 0;
  overflow-wrap: anywhere;
}

.vp-friend.only-title .content {
  margin-top: 30px;
}

.content .title {
  padding-bottom: 8px;
  font-size: 20px;
  font-weight: 700;
  color: var(--vp-friends-name-color);
  transition: color var(--vp-t-color), border-bottom var(--vp-t-color);
}

.content .title::before {
  position: absolute;
  inset: 0;
  z-index: 1;
  content: "";
}

.content .location,
.content .organization {
  display: flex;
  gap: 8px;
  align-items: center;
  padding-top: 16px;
  font-size: 14px;
  color: var(--vp-friends-text-color);
  opacity: 0.8;
  transition: color var(--vp-t-color);
}

.content .location + .organization {
  padding-top: 0;
}

.content .desc {
  padding-top: 16px;
  line-height: 1.5;
  color: var(--vp-friends-text-color);
  transition: color var(--vp-t-color);
}

.content .desc.offset {
  margin-top: 4px;
  margin-left: -104px;
}

.content :deep(.vp-social-links) {
  justify-content: flex-end;
  margin-top: 8px;
}

.content :deep(.vp-social-links .vp-social-link) {
  position: relative;
  z-index: 2;
}

.vp-friend.no-desc .content :deep(.vp-social-links) {
  justify-content: flex-start;
}

.content :deep(.vp-social-link) {
  color: var(--vp-friends-name-color);
}
@media (max-width: 639px) {
  :global(.vp-friends .friends-list) {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .vp-friend {
    gap: 12px;
    padding: 16px;
  }

  .avatar {
    flex-basis: 64px;
    width: 64px;
    height: 64px;
  }

  .content .title {
    font-size: 18px;
  }

  .vp-friend.only-title .content {
    margin-top: 18px;
  }

  .content .desc.offset {
    margin-left: -76px;
  }
}
</style>
