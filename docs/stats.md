---
title: 二毛博客访问统计
description: 查看去重浏览量、热门页面和流量来源。
pageClass: custom-page-class
layout: Layout
sidebar: false
aside: false
comments: false
stats: false
permalink: /stats/
---

<StatsDashboard />

<style>
.custom-page-class .vp-doc,
.custom-page-class .vp-doc-container .content,
.custom-page-class .vp-doc-container .content-container {
  max-width: 1180px !important;
}

.custom-page-class .vp-doc > h1 {
  max-width: 860px;
}

@media (max-width: 719px) {
  .custom-page-class .vp-doc {
    padding-inline: 16px;
  }
}
</style>
<script setup>
import StatsDashboard from '@stats/StatsDashboard.vue'
</script>
