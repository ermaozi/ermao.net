---
title: macOS ClashVergeRev 安装与使用指南
createTime: '2025/01/22 22:50:41'
updateTime: '2026/12/18 08:14:10'
pageClass: reader-page
permalink: /article/6vxkmmuh/
description: Mac 下载 Clash Verge Rev 怎么选 DMG？从 M 系列和 Intel 安装包、导入机场订阅到用 Safari 核对节点，附系统代理、TUN 和卸载排查。
tags:
  - 翻墙
  - 科学上网
  - Clash
  - macOS
  - Mac
---

同样是 MacBook Pro，下载页那两个 `.dmg` 该点哪一个？

点屏幕左上角的苹果标志，打开「关于本机」。看见「芯片」那一栏写着 **Apple M** 开头的，选 `aarch64.dmg`。写着「处理器」和 **Intel**，选 `x64.dmg`。

<!-- more -->

<ToolGuideHeader tool="verge" />

## 1. 下载与安装

### 去 GitHub 找 DMG {#选择版本}

[官方安装说明](https://www.clashverge.dev/install.html)列出的要求是 **macOS 12 及以上系统**。在「关于本机」里顺便看一眼系统版本，特别是还在用 Intel 老款 Mac 的同学。

打开上面的 GitHub 下载页，往下翻到「Assets」。文件没列全就点「Show all assets」，再按 `⌘ F` 搜 `.dmg`。看到文件名最后还有 `.sig` 的，跳过去，那是签名文件。

老读者收藏的两个本站下载地址是镜像，不是上游官方发布渠道。这两个链接已经失效，换成收藏 [Clash Verge Rev 官方发布页](https://github.com/Clash-Verge-rev/clash-verge-rev/releases) 就行。

### 拖到「应用程序」再启动 {#安装过程}

双击下载好的 `.dmg`，会弹出下面这个窗口。图里猫头在右边，文件夹在左边。**把猫头拖进 Applications，等它复制完。**

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/verge-mac-dmg.png" width="748" height="478" alt="打开 DMG 后，将右边的 Clash Verge 拖进左边的 Applications 文件夹" loading="lazy" decoding="async">
<figcaption>窗口里两个图标的位置可能会换，认准 Applications 文件夹。（<a href="https://www.clashverge.dev/install.html">Clash Verge 官方安装图</a>）</figcaption>
</figure>

关掉这个窗口，点一下桌面，按 `⌘ ⇧ A`，访达就会打开「应用程序」。**从这里启动 Clash Verge**。这样以后把下载的安装映像推出去，软件还在。

已经双击过安装窗口里的猫头，也看见菜单栏图标了？先从菜单栏退出，再到「应用程序」里看看有没有 Clash Verge。没有的话，回到刚才那个窗口，把拖动这一步补上。

如果 macOS 提示无法验证开发者或无法检查恶意软件，先停下来核对下载地址和文件完整性，再对照 [Apple 对各类警告的说明](https://support.apple.com/zh-cn/102445)。新版系统可在「系统设置 → 隐私与安全性」里查看相关提示。**若提示有恶意软件、将损坏电脑或文件已损坏，不要强行打开。** 也别复制网上关闭系统保护的命令。

## 2. 基本设置

### 导入机场订阅 {#添加订阅链接}

电脑上装好 Clash Verge，里面还没有节点。到机场后台找「复制 Clash 订阅」，别直接复制 Safari 地址栏里的网址。找不到这项的话，先看[怎么认订阅地址](/article/jichang-subscription-guide/)，或者到[机场汇总](https://www.ermao.net/posts/vpn)核对这家是否支持通用订阅。

打开「订阅」，点一下「订阅文件链接」，按 `⌘ V` 粘贴，点「导入」。**出现新卡片后点一下它**，让刚导入的配置生效。

拿到的是 `.yaml` 文件？从访达直接拖进「订阅」页也行。拖不进去就点「新建」，类型选「本地」，选好文件再保存。可以对照[官方导入说明](https://www.clashverge.dev/guide/profile.html)和[订阅页面截图](/article/0gematwc/#配置)。

### 选个节点，用 Safari 试一次 {#选择代理节点}

1. 打开「代理」，选「规则」。展开可以手动选节点的那一组，点一个节点，记住名字。
2. 到「设置」打开「系统代理」。先不用动「虚拟网卡模式」。
3. 在 Safari 打开你要用的网站，回到 Clash Verge 的「连接」，搜这个域名。请求结束得快的话，再看看「已关闭」。

比如刚才选了个日本节点，网页也打开了，怎么知道用上没有？

- 「链路」里写着 `DIRECT`，这次访问走的就是直连。回头看看命中了哪条[规则](/blog/clash-rules-config/#single-domain)。
- 「链路」里有节点名，跟你选的不一样，看看中间经过了哪个代理组。去那个组里换，再开一个 Safari 无痕浏览窗口试试。
- 搜不到这个域名，先看下面的[系统代理开关](#_4-系统代理与-tun-设置)。

## 3. 代理模式说明

在「代理」里选了「直连」，再去「设置」一看，系统代理怎么还开着？

这两个地方管的事儿不同。系统代理开着，Safari 还会把请求送到 Clash。接下来才轮到「规则」「全局」「直连」决定**这条请求从哪儿出去**。

| 模式 | 请求怎么走 |
| --- | --- |
| 规则 | 按配置逐条匹配。比如一个网站走香港节点，另一个网站直连，平时用这个就行。 |
| 全局 | 已进入客户端的流量统一使用全局策略组中选定的出口，选择直连时仍为直连。 |
| 直连 | 请求经过本机的 Clash，再从本地网络直接访问目标。选直连后，系统代理的开关可能仍然开着。 |

各模式的具体区别见[官方名词解释](https://www.clashverge.dev/guide/term.html)。

## 4. 系统代理与 TUN 设置

刚才 Safari 里能打开的网站，到了终端里却连不上。先把「连接」页摆在一边，再跑一次原来的命令。要是只看见了 Safari 的请求，先别忙着换成「全局」，终端里那条请求可能压根儿没进 Clash。

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/verge-system-proxy.png" width="2006" height="972" alt="Clash Verge 设置页内系统代理开关已开启，虚拟网卡开关未开启" loading="lazy" decoding="async">
<figcaption>这里打开的是 Clash Verge 自己的「设置」，先认准「系统代理」这一行。（<a href="https://www.clashverge.dev/guide/quickstart.html">官方快速入门，旧版 Mac 界面</a>）</figcaption>
</figure>

- **系统代理**仅影响遵循 macOS 系统代理设置的应用。先看那个程序自己的网络设置里有没有「使用系统代理」，选好后重新连接。
- **TUN（虚拟网卡模式）**可以通过虚拟网卡接收部分不读系统代理的程序发出的请求。[实际范围受路由和排除项等配置影响](https://wiki.metacubex.one/config/inbound/tun/)。确实需要时，按应用提示核对服务组件和所需权限，再单独试这个程序。

这两个是独立开关，并非软件规定必须二选一。排查时一次只改一个，重试刚才那条命令，看看「连接」里有没有多一条记录。

::: details 想看两个开关分别控制什么？

可以对照 [v2.5.8](https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.5.8/src/components/shared/proxy-control-switches.tsx) 和 [v2.6.0](https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.6.0/src/components/shared/proxy-control-switches.tsx) 的源码，搜 `toggleSystemProxy` 就能找到系统代理开关。

:::

## 5. 问题排查

**换了机场，怎么还是原来的节点？**

到「订阅」重新点选新卡片，等切换完成再打开「代理」。卡片没添加成功，就检查套餐是否过期、复制的链接是否完整，尤其别漏掉问号后面的内容。截图发给别人时记得遮住整个地址。

**退出软件以后，Safari 连原来能用的网站都打不开。**

重新打开 Clash Verge，先关掉系统代理和 TUN，再访问原来的网站。若仍有问题，新版 macOS 可以到「系统设置 → 网络 → 当前使用的网络服务 → 详细信息 → 代理」检查是否还指向本机。公司或学校配的代理先跟管理员确认，别一股脑全删了。

**关掉 TUN 后，网站域名解析失败。**

如果旧版退出后 DNS 恰好还留着 `114.114.114.114`，可以对照 [v2.5.8 发布说明](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/v2.5.8)里那条 macOS 修复。先记录系统版本和原来的 DNS 设置，再备份配置、核对软件版本。这一修复不代表所有断网或 DNS 故障都有同一原因。

## 6. 卸载 Clash Verge Rev

只想临时断开，关掉用过的开关就行。要彻底卸载，**先处理后台服务，再删应用**。服务进程可以在退出软件后继续运行，仅把应用移到废纸篓不等于卸载服务。

1. 先备份还要用的订阅和配置，关闭系统代理和 TUN，确认 Safari 能正常上网。
2. 如果装过服务，按[官方卸载说明里 macOS 的方法 2](https://www.clashverge.dev/uninstall.html)核对应用路径，使用应用自带的 `uninstall-service` 卸载。应用删早了，就找不到这个工具了。
3. 退出 Clash Verge，在「应用程序」里把它移到废纸篓。先保留备份和废纸篓里的应用，确认网络正常后再处理。

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
