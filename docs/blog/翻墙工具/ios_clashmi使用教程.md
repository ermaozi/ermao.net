---
title: iOS Clash Mi 使用教程（2026最新版）：下载安装、订阅导入与常见问题
createTime: 2026/03/05 10:34:23
updateTime: 2026/12/24 13:47:45
pageClass: reader-page
permalink: /blog/clashmi/
description: 给 iPhone、iPad 装 Clash Mi，按截图导入 Clash 订阅、选节点和查看连接。再看 YAML 报错、刚连上就断、切了订阅还有旧节点怎么办。
tags:
  - Clash Mi
  - iOS翻墙
  - 科学上网
  - mihomo
  - Clash教程
---

刚写这篇教程那会儿，我把手机上的主力客户端换成 Clash Mi 已经有一个来月了。电脑上用的是 Clash Verge Rev，换到 iPhone 上，机场后台复制的还是那条 Clash 订阅。

第一次打开，首页上「我的配置」和「代理」挨在一起。**先点「我的配置」**，[把地址粘进去](#第-1-步-把订阅链接导进去)，等节点出来了再去「代理」里选。

<!-- more -->

<ToolGuideHeader tool="clashmi" />

## iPhone 上下载哪个？ {#一、怎么下载并安装-clash-mi}

### iOS / iPadOS

iPhone 和 iPad 用户直接装 [App Store 正式版](https://apps.apple.com/us/app/clash-mi/id6744321968)，免费下载，开发者是 **Supernova Nebula LLC**，需要 iOS 或 iPadOS 15 及以上。链接打开的是美区商店，实际能不能获取要看自己账号所在的地区。

::: details 商店里好几个叫 Clash 的，怎么认？
![Clash Mi 的蓝色猫咪图标 =100x100](https://image.ermao.net/images/blog/clashmi/20260305_103545-57abfa.png)

这是我写教程时的图标。图标以后可能换，点进商店看开发者和上面的链接，App ID 是 `6744321968`。
:::

[官方 TestFlight](https://testflight.apple.com/join/bjHXktB3) 是给想试新功能的朋友用的，名额有限。正式版和测试版会互相覆盖，平时用正式版就行。要切换，先看[备份和重装](#_6-无法下载或更新-clash-mi)。

### macOS

Mac 版通过官方 DMG 安装包安装和更新，当前正式版需要 macOS 13（Ventura）或更高版本（[官方版本说明](https://github.com/KaringX/clashmi/releases/tag/v1.0.35.3002)）。到[官网下载稳定版](https://clashmi.app/download#macos)，打开 `macos_universal.dmg` 结尾的文件，把应用拖到「应用程序」。详见[官方 macOS 安装指南](https://clashmi.app/guide/macos)。

### Android / Harmony / Windows / Linux 用户

[官网下载页](https://clashmi.app/download)里按系统分别放了安装包，安卓手机和安卓电视的包也分开了。下文拿 iPhone 演示。

## 要复制哪一条订阅？ {#使用前准备}

<span id="聊聊-clash-mi-到底好在哪"></span>

打开机场会员中心，找「一键订阅」或「复制订阅」。有好几个按钮，优先点 **Clash / Mihomo**。只看到「通用订阅」就先确认是否支持 Clash。还没订阅的，可以先看[小火箭和 Clash 订阅有什么区别](/posts/vpn/#ios-subscription)。

Clash Mi 用的是 mihomo 内核，要拿到一份 Clash 配置。链接末尾带一长串字符很正常，不一定会写 `.yaml`。直接复制当前网页的网址，拿到的往往是会员中心的登录页。

先认一下首页。下面这张图里，「我的配置」显示现在用的订阅，「代理」显示这份配置选了哪个节点。换机场看前者，换地区看后者。

![Clash Mi 首页，「我的配置」和「代理」上下相邻 =320x434](https://image.ermao.net/images/blog/clashmi/20260305_103743-3935fc.png)

## 导入订阅、选节点、连接 {#二、只需-3-步-轻松连上外网-以-ios-为例}

### 第 1 步：把订阅链接导进去

打开「我的配置」，点右上角 `＋`，选「添加配置链接」。把整条地址粘到上面的大框里，下面的「备注」写机场名。填完点右上角的对勾。

![Clash Mi 的「配置链接/内容」框、备注和右上角保存按钮 =560x381](https://image.ermao.net/images/blog/clashmi/20260305_103809-b1ab1b.png)

### 第 2 步，点一下刚加的配置 {#第-2-步-告诉软件-我要用这个配置}

同一台手机里可以存好几份订阅。回到列表，**点一下刚加的那一项**。再看首页「我的配置」后面的名字变了没有。明明换了机场却还显示旧节点，先检查这儿。

![Clash Mi 配置列表，点要使用的那一项 =560x277](https://image.ermao.net/images/blog/clashmi/20260305_103816-7c1edf.png)

### 第 3 步，打开连接，选一个节点 {#第-3-步-一键起飞}

回首页，先用「规则」，打开图中箭头指着的开关。第一次会弹出添加 VPN 配置的系统提示，确认是刚打开的 Clash Mi 再允许。

![Clash Mi 开启连接，首页显示「已连接」和当前代理 =320x362](https://image.ermao.net/images/blog/clashmi/20260305_103836-d45527.png)

点「代理」，找到配置里的「节点选择」或类似名称的组。想指定地区就直接点一个具体节点。选「自动选择」时，过一会儿节点可能自己换掉。组名由配置决定，不一定跟图里一样。

## 怎么知道网页走了哪个节点？ {#三、关于在线面板的小知识}

用 Safari 打开你打算访问的网页，再回 Clash Mi，打开「面板 → 连接」，按域名找刚才那次请求。网页载入很快时，可以重新刷新一次，或去「已关闭」里找。

- **看到节点名**，再对一下地区。要是跟刚选的不一样，看看这条请求匹配的组。有的订阅给视频单独分了组，改总开关下面的节点不一定能管到它。
- **看到 `DIRECT`**，说明这条请求走了直连。国内网站经常会这样，想让它走代理得看匹配了哪条规则。

用完回首页关掉连接。下次再打开，订阅还在，不用重新添加。

## 常见问题 {#四、那些大家最容易卡住的问题-faq}

### 1. 开了「全局」还是走直连 {#_1-开了-全局-global-却还是上不了网}

「全局」有自己的一组选项。打开「代理 → GLOBAL」，如果里面选的是 `DIRECT`，改成可用的节点或「节点选择」，再刷新原来的网页。排查完记得切回「规则」。

### 2 连接成功但流量一直为 0

不打开网页时速度为零很正常。刷新网页仍没流量，「连接」里也没记录，再看「核心设置 → TUN」。如果由 Clash Mi 管理 TUN，记下原来的开关状态，按[官方 FAQ](https://clashmi.app/guide/faq)打开「覆写」和「启用」后重连。没改善就恢复。一直用机场原配置的，可以先让服务商确认配置是否适配 iOS。

### 3 订阅添加失败

| 提示或现象 | 先查什么 |
| --- | --- |
| 提示 `yaml: line` | 重新复制 Clash 链接。只有这份配置报错，把行号和报错内容发给服务商，记得遮住链接。 |
| 浏览器里看得到套餐，应用里更新失败 | 重新登录会员中心确认订阅地址有没有重置。服务商明确要求指定 `UserAgent` 时，再去「应用设置」按说明填写。 |
| 只有 V2Ray 或 sing-box 链接 | 问服务商能不能提供 Clash 配置。改文件后缀没用，也别把私人订阅交给陌生转换网站。 |

### 4 iOS 点击连接后立刻断开

先看报错。没有具体提示，试一下同一家提供的精简配置。精简版能连、原版一启动就断，再考虑 iOS 的 VPN 扩展内存限制。可以请服务商减少 `geosite`、`geoip`、`ip-asn` 规则，或在支持时换成 `mrs` 规则集。

### 5 Windows 报错 `configure tun interface: Access is denied`

这是电脑启用 TUN 时的权限提示。确认安装包来自官网、确实需要 TUN，再退出应用，以管理员身份重开 Clash Mi。

### 6 无法下载或更新 Clash Mi

#### iOS / iPadOS

先确认自己的 Apple ID 在当前商店能重新下载，再考虑移除应用。尤其是装过 TestFlight 的，先把订阅地址、自定义配置和设置单独备份好，确认知道怎么恢复。[苹果也提示](https://www.apple.com/legal/internet-services/itunes/testflight/)，切换版本可能丢数据。

如果机场把订阅绑到了 `X-HWID`，先问清怎么重新绑定。有些系统卸载后会生成新值，恢复备份也未必能找回来。

#### macOS

先看系统是否达到 macOS 13。如果还在用 macOS 12，先保留能正常运行的旧版，不要直接覆盖安装新版。自动更新失败，可以到[官网](https://clashmi.app/download#macos)重新下载 DMG，照[安装指南](https://clashmi.app/guide/macos)更新。

### 7 Clash Mi 会泄露数据吗

[商店「App 隐私」](https://apps.apple.com/us/app/clash-mi/id6744321968)里的「不收集数据」来自开发者申报，苹果没有验证。它也不涵盖你用的机场。订阅链接、二维码、配置备份和面板的 `secret` 都要自己保管。日常选节点，用内置面板就够了。

### 8 如何通过外部链接控制连接

在 iOS「快捷指令」里使用「打开 URL」时，按需要选一条。先在 App 里完成配置和首次授权。

| 操作 | URL |
| --- | --- |
| 连接 | `clash://connect?background=true` |
| 断开 | `clash://disconnect?background=true` |
| 重连 | `clash://reconnect?background=true` |

## 自己写配置时注意这几项 {#五、进阶补充}

- 按[官方说明](https://clashmi.app/guide/faq)，添加订阅时可用 `overwrite=false` 关闭默认覆写。服务商签过名的地址别自行改参数。
- Geo Ruleset 在「核心设置」里设更新间隔。面板里某些更新按钮受平台限制。
- [内置面板](https://clashmi.app/guide/online-panel)需要的 `secret` 在「核心设置」里。别为了打开面板把它发给别人。

## 延伸阅读

[手机上怎么选客户端](/blog/how-to-vpn-on-mobile/) · [安卓 Clash Meta](/article/eh8f4n86/) · [电脑上用 Clash](/blog/how-to-vpn-on-computer/)

[小火箭订阅图解](/article/z747kgjd/) · [小火箭分流规则](/blog/shadowrocket-rules-config/) · [机场套餐对比](/posts/vpn/)

<LinkCard title="共享 Apple ID 使用前先看风险" href="/blog/freeappleid/" description="优先用自己的账号。不要把别人的账号登录到手机设置或 iCloud。" />

<a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link">查看 Apple ID 商品类别（推广）</a>。本站未核实具体商品。获取账号不等于取得应用授权，请先确认商店地区、账号归属和后续验证方式。

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
