---
title: 安卓手机用 v2rayNG，订阅和扫码分别点哪个加号？

createTime: 2026/12/17 21:10:09
updateTime: 2026/12/18 09:17:21
pageClass: reader-page
permalink: /blog/v2rayng/
tags:
  - v2rayNG
  - Android
  - V2Ray
  - 翻墙工具
  - 机场订阅
description: 安卓手机选 v2rayNG 的 arm64 还是 universal 包？按新版界面添加订阅分组、更新节点或扫码导入，学会检查连接，排查只有个别 App 连不上的问题。
---

同样是往 v2rayNG 里加节点，有的教程让你点右上角的加号，有的却让你先点左上角。

拿到的是机场发的订阅链接，先点左上角，进[订阅分组](#subscription)。拿到的是一个节点的二维码，直接点右上角[扫一扫](#scan)。二维码就存在这台手机里也能扫。

<!-- more -->

<ToolGuideHeader tool="v2rayng" />

## 安卓手机下载哪个 APK？

点上面的 GitHub 下载，展开 `Assets`，搜 `_universal.apk`，你会发现光通用版就有好几个文件。

第一次装，找名字里没带 `-fdroid`、末尾是 **`.apk`** 的文件。近几年的安卓手机大多能装 `arm64-v8a`，拿不准就下 `universal`，文件大一点。老手机或电视盒子只支持 32 位 ARM 的，选 `armeabi-v7a`。

<figure class="guide-shot release">
<img src="/img/fanqiang-tools/guides/v2rayng-assets.jpg" width="664" height="489" alt="v2rayNG 标准版发布文件，arm64、32 位 ARM 和 universal 各有 APK 和签名" loading="lazy" decoding="async">
<figcaption><a href="https://github.com/2dust/v2rayNG/releases/tag/2.3.15">2.3.15 标准版</a>。第一行是 64 位 ARM 版，第五行是通用版。带 .sig 的是签名。</figcaption>
</figure>

新版要求 Android 7.0 或更高版本。给旧版升级的同学，先看看原来装的是哪个版本。带 `-fdroid` 的包名和标准版不同，装完桌面上多出一个图标，点开里面空空的，原来那些节点可能还在另一个里。

点开下载好的 APK。系统问要不要允许这个来源安装应用，先核对一下下载的是 2dust 发布的文件。临时给了浏览器安装权限的，装完就可以关掉了。

## 复制了机场订阅，下一步点哪里？ {#subscription}

先复制机场后台的 **V2Ray 或 v2rayNG 订阅地址**。如果你下载下来的是一份 Clash YAML 文件，安卓上用 [Clash Meta](/article/eh8f4n86/) 导入方便些。

点左上角的「☰」，看下图。第一项就是咱们要找的，点进去，再点右上角的「＋」。

<div class="guide-pair">
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/v2rayng-menu.jpg" width="1260" height="2800" alt="v2rayNG 侧边栏第一项是订阅，下一项是分应用设置" loading="lazy" decoding="async">
<figcaption>图里叫「订阅」，2.3.15 里叫「订阅分组」。<a href="https://github.com/2dust/v2rayNG/pull/6068">项目组侧边栏示例</a></figcaption>
</figure>
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/v2rayng-group-display.jpg" width="1260" height="2800" alt="设置里的用户界面设置，可选择显示全部组标签页" loading="lazy" decoding="async">
<figcaption>想把几家机场的节点放在一起看，进「设置」打开「显示“全部”组标签页」。<a href="https://github.com/2dust/v2rayNG/pull/6067">项目组设置页示例</a></figcaption>
</figure>
</div>

「备注」填机场名，往「URL（可选）」里粘贴订阅地址。打开「启用更新」，点右上角的「✓」保存。请求头、过滤条件和自动更新间隔先留着别动。

**刚才明明开了「启用更新」，怎么一个节点都没有？**

再点一下分组页顶部「＋」旁边的圆箭头。弹出几个选项，先只打开「更新订阅」，点「确定」。等它提示「已更新 … 个配置」，回首页看看节点出来了没有。

每一组旁边的小开关，管的是这次更新要不要算上它。比如你有三家机场，只想更新其中一家，先把另外两家的「启用更新」关掉，更新完记得恢复。

顺带说一句，第一次用，先别勾「测试后自动删除无效配置」。万一刚好从 Wi-Fi 切到流量，测试时超时了，原本能用的节点也可能被删掉。

只有一组的时候，回首页可能直接就是节点列表。加了第二家，点上方的机场名字，或者在列表左右滑动就能切换。

## 电脑上有二维码，手机上怎么扫？ {#scan}

电脑上把二维码放大，手机回 v2rayNG 首页。这回点**右上角的「＋ → 扫描二维码」**，按提示允许相机，对着屏幕扫一下。

二维码就在这台手机的相册里呢？还是进「扫描二维码」，点顶部的小图片图标，选那张图就行。[这个按钮](https://github.com/2dust/v2rayNG/blob/2.3.15/V2rayNG/app/src/main/java/com/v2ray/ang/ui/ScannerActivity.kt)能直接读手机里的图片，省得再找台手机拍来拍去。

如果手里是 `vless://`、`vmess://` 或 `trojan://` 开头的一长串文字，整条复制下来，点首页「＋ → 从剪贴板导入」。

扫了一个节点的二维码，列表里就多一条。想把机场所有线路都导进来，回后台找[订阅地址](/article/jichang-subscription-guide/)。**二维码和订阅地址一样，别发到群里。**

## 选节点、连上和断开 {#connect}

点一下节点名，看这一行左边有没有多出一条竖线。再点右下角的三角形。第一次用 VPN 模式，安卓会弹出连接请求，确认是 v2rayNG 后允许。

看屏幕最下面那行字，**「已连接。点击检查连接。」是可以点的**。点一下，等它显示延时，再切回浏览器，刷新刚才打不开的网页。底部测的是测试地址，你平时用的 App 还得单独试一下。

用完回首页，刚才那个三角形变成了方块。点一下，底下显示「未连接」就关好了。下次直接点三角形，分组和节点都还在。

## 浏览器能用，为什么有个 App 连不上？ {#apps}

比如 Chrome 可以打开网页，换个浏览器就打不开。先别删订阅。还记得上面的[侧边栏截图](#subscription)吗？「订阅」下面一项就是「分应用设置」。

看一眼「启用分应用」。没开就不用动这里。开了的话，同样是给浏览器打个勾，下面这两种模式意思刚好相反。

| 当前模式 | 要让这个 App 交给 v2rayNG 处理 |
| --- | --- |
| 常规 | 勾选这个 App |
| 绕行 | 取消勾选这个 App |

改完断开再连，重新打开那个 App。分应用设置决定哪些应用交给 v2rayNG，实际访问某个网址时还要看路由规则。

如果所有 App 都连不上，先换同组另一个节点，再分别用 Wi-Fi 和手机流量试一下。安卓同一个用户下同时只能有一个活动的 VPN，手机上另一个用本地 VPN 的去广告工具也可能跟它冲突。

[官方 APK 选包说明](https://github.com/2dust/v2rayNG/wiki/Release-files-introduction-for-Android) · [2.3.15 订阅分组说明](https://github.com/2dust/v2rayNG/releases/tag/2.3.15) · [电脑上用 v2rayN](/blog/v2rayn/)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
