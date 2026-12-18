---
title: sing-box 安卓版下载和使用教程，SFA 怎么导入订阅和本地配置？
createTime: 2026/12/17 21:11:14
updateTime: 2026/12/18 08:26:08
pageClass: reader-page
permalink: /blog/sing-box-android/
tags:
  - sing-box
  - Android
  - 科学上网
  - 机场订阅
description: sing-box for Android（SFA）安装包怎么选？从机场导入远程配置，或从手机导入本地 JSON 文件，再看连接详情，查清网页走了哪个节点。
---

已经把机场订阅复制好了，打开 sing-box，却找不到往哪儿粘？

在「仪表」的「配置」一栏点 **＋ → 手动创建**，把「类型」从「本地」换成 **「远程」**，下面就多了一个 `URL` 输入框。手里已经有一份 sing-box 的 `.json` 文件，直接[从文件导入](#本地配置)。

<!-- more -->

<ToolGuideHeader tool="sfa" />

## 哪个 APK 才是安卓版？

sing-box for Android 简称 **SFA**。点上面的「GitHub 下载」，在发布页展开 `Assets`，用浏览器的「在页面中查找」搜 `SFA-`。只搜 `.apk` 会翻出一大堆给 Linux 和 OpenWrt 用的包，手机装不了。

**Android 7 及以上**，认准 `SFA-` 开头、中间没带 `legacy` 的。确定是 64 位 ARM 手机，选 `arm64-v8a.apk`。不清楚的，选 `universal.apk`。只有 Android 5 和 6 才需要找 `legacy-android-5` 这一排。

<figure class="guide-shot release">
<img src="/img/fanqiang-tools/guides/sfa-assets.jpg" width="726" height="735" alt="同一页里的两个 SFA 通用包，一个带 legacy-android-5，另一个不带" loading="lazy" decoding="async">
<figcaption><a href="https://github.com/SagerNet/sing-box/releases/tag/v1.14.9">1.14.9 下载页</a>。两个通用包里，Android 7 及以上选图中最后一个。</figcaption>
</figure>

下载后在浏览器的下载记录里点开 APK，核对应用名称再安装。

手机上能用 [Google Play](https://play.google.com/store/apps/details?id=io.nekohasekai.sfa)，也可以直接从商店安装。不过，如果你只想让个别 App 走代理，建议一开始就选 GitHub 上的 APK。按[官方权限说明](https://github.com/SagerNet/sing-box/blob/v1.14.9/docs/clients/android/features.zh.md)，商店版要额外配合 Shizuku、Root 或 Xposed 才能用「分应用代理」。

## 订阅链接填在哪儿？

先看一眼机场后台，点「复制订阅」时能选 **sing-box**，咱们就用这一条。只有「Clash 订阅」的话，安卓手机装 [Clash Meta](/article/eh8f4n86/) 更省事。

### 机场给了一个网址

1. 打开底部的「仪表」，在「配置」卡片上点 **＋ → 手动创建**。名称可以填机场名。要是同一家买了两个套餐，就把「月付」「流量包」也写上，免得弄混。
2. 「类型」选 **「远程」**，把完整订阅地址粘到 `URL` 里。保留「自动更新」，点「创建」。
3. 回「仪表」，核对「配置」里选中的名字。名字下面有个云朵图标，旁边写着「远程」，还能看到上次更新的时间。

以后机场通知你更新订阅，点这张卡片上的 **圆箭头** 就行。更新成功会短暂显示一个对勾。如果找不到圆箭头，先看看名字下面是不是写着「本地」。

**订阅地址最后一定要有 `.json` 吗？** 不用。点「创建」时，SFA 会从链接下载内容，再检查能不能读懂。机场的登录页、Clash 的 YAML、单个 `vless://` 节点都不能直接填进来。拿不准就问客服「有没有能直接导进安卓 SFA 的完整配置链接？」

### 手机上已经有一个 JSON 文件 {#本地配置}

打开「仪表」，在「配置」卡片上点 **＋ → 从文件导入**。到下载目录选中那份 JSON，核对名称后点「导入」。如果有好几份配置，点当前配置名就能切换。

比如你导入了一份 `home.json`，过了两天，机场又给你发了一份同名的文件。哪怕下载时点了「覆盖」，SFA 用的还是旧配置。**导入时 SFA 自己存了一份。** 把新文件改个好认的名字，再导入一次，确认能用了再删旧的。

## 怎么启动，在哪儿换节点？

先断开手机上其他代理 App 的 VPN 连接，再点「仪表」右下角的 **▶**。

- 配置里用了 TUN，安卓第一次会问是否允许建立 VPN 连接。确认是刚装的 sing-box 发起的，再点允许。
- 没弹窗也可能是以前授权过了。如果配置只开了本机的 HTTP 或 SOCKS 代理端口，普通浏览器不会自动使用它。想让手机里的 App 一起用，先确认拿到的是带 TUN 的安卓配置。

状态栏显示「已启动」后，找一下旁边的**文件夹图标**。点开「组」，展开可以手动选择的分组，点想用的节点。如果配置里没有分组，文件夹图标就不会出现。用完点状态栏的 **■** 停止。

## 显示已启动，网页到底走了哪条线路？

拿浏览器打开 GitHub 试试。切回 SFA，点「已启动」旁边**带数字的线缆图标**，在「连接」里搜 `github.com`。如果页面已经加载完了，列表里没找到，把「活动」切到「全部」，再搜一次。

点开刚才那条连接，看看「出站」和「出站类型」。如果出站显示的是分组名，往下找 **「链」**，里面能看到经过的分组和节点。

出站类型显示 `direct`，说明这次请求走的是直连，再看「匹配规则」。规则指定直连，换节点也不会改变这条请求的走法。

**浏览器能用，只有某个 App 一直没记录？** 到「设置 → 配置覆盖 → 分应用代理」看看。如果开了白名单，勾选的应用才走 SFA。选的是黑名单，意思正好反过来，勾选的应用会被排除。

## 点了启动又停了，日志怎么看？

打开「日志」，从刚才点启动的时间往下找。比如下面这张图，最后一行写着 `sing-box started (0.33s)`。这里的 0.33 秒是 sing-box 启动花的时间，跟节点延迟没关系。

<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/sfa-log-started.png" width="266" height="592" alt="SFA 旧版日志，最后一行 INFO 显示 sing-box started (0.33s)，表示程序已启动" loading="lazy" decoding="async">
<figcaption>找 sing-box started 这一行，后面可能还有别的日志。<a href="https://play.google.com/store/apps/details?id=io.nekohasekai.sfa">Google Play 旧版示例图</a>中的菜单位置与新版有差别。</figcaption>
</figure>

如果刚点启动就报错，先看弹窗或日志里的第一条错误。比如提示 `unknown field`，后面跟着的就是 SFA 不认识的字段名。把字段名和客户端版本一起告诉提供配置的人，问问这份配置适用于哪个版本。

找人帮忙时，截报错那几行就够了。订阅地址、二维码和配置里的密码都要遮住，别把整份 JSON 发到群里。

[机场订阅怎么选](/article/jichang-subscription-guide/) · [手机翻墙教程](/blog/how-to-vpn-on-mobile/) · [SFA 官方下载说明](https://sing-box.sagernet.org/en/docs/clients/android/)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
