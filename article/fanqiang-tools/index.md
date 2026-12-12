---
url: /article/fanqiang-tools/index.md
description: >-
  按 Windows、macOS、Linux、Android、iOS 选择 Clash Verge Rev、Clash Mi、Shadowrocket 或
  v2rayNG。附官方下载、订阅导入和连接排查步骤。
---
第一次装翻墙工具，先看你手上的**订阅格式**，再按设备选客户端。服务商给的是 Clash 订阅，就用支持 Clash 的应用；给的是 v2rayN、v2rayNG 或 sing-box 专用订阅，就按对应名称选。只有一条节点链接的，找客户端里的「导入节点」，不要粘到「订阅」里。

## 电脑和手机分别装什么？

| 设备 | 客户端与安装教程 |
| --- | --- |
| Windows | [Clash Verge Rev 安装教程](/article/0gematwc/)；服务商只提供 v2rayN 格式时，装 v2rayN（见下方官方下载） |
| macOS | [Clash Verge Rev 安装与使用](/article/6vxkmmuh/)，下载时分清 Apple 芯片版和 Intel 版 |
| Linux 桌面 | [Linux 客户端选择与安装](/blog/how-to-vpn-on-computer/)；已拿到 Clash 订阅可选 Clash Verge Rev |
| Android | Clash 订阅用 [Clash Meta for Android](/article/eh8f4n86/)；v2rayNG 专用订阅用 v2rayNG |
| iPhone／iPad | Clash 订阅可用 [Clash Mi](/blog/clashmi/)（iOS／iPadOS 15 起）；已有小火箭或拿到专用订阅，按 [Shadowrocket 教程](/article/z747kgjd/) 导入 |
| 路由器／电视 | 要给多台设备联网，再看[软路由全屋指南](/blog/softrouter/)；只是手机或电脑用，先不用改路由器 |

如果服务商只允许用自己的 App，按它给的客户端安装。连不上时不要挨个下载表里的工具，先确认订阅格式是否匹配。还没准备订阅，可以先读[机场订阅新手指南](/article/jichang-subscription-guide/)或直接看[机场套餐汇总](/posts/vpn/)。

## 从安装到连通

1. **下载安装。** 用上表选一个客户端。Windows 选 x64 或 ARM64，Mac 选 Apple 芯片或 Intel；不确定就先在系统设置里看设备信息。官方下载见下方。
2. **复制对应的订阅。** 在服务商面板找到客户端名称对应的链接。例如用 Clash Verge Rev，就选「Clash 订阅」。订阅链接里通常带账户凭据，不要发给别人，也不要交给不明订阅转换网站。
3. **导入并确认有节点。** Clash Verge Rev 在「订阅」里粘贴链接并导入，再到「代理」选一个节点。手机端按上表的教程导入。列表为空时先刷新订阅，不必重装。
4. **打开连接。** 电脑先启用系统代理，用浏览器测试；有些应用不走系统代理，再按教程检查 TUN。手机打开客户端连接开关，首次连接时系统会要求允许添加 VPN 配置。日常用规则模式，检查当前策略组选中了可用节点。
5. **用浏览器验收。** 打开你原来想访问的目标网站，再打开一个平时可访问的国内网站。目标站能打开、国内站也正常，再去测试其他应用。客户端显示「已连接」或测出延迟，不代表目标网站一定可用。

**系统代理和规则模式可以同时开。** 系统代理决定支持它的应用会不会把流量交给客户端；规则模式决定进了客户端的流量走代理还是直连。

## 连不上先查哪里？

| 现象 | 先做什么 |
| --- | --- |
| 订阅提示格式错误或节点列表为空 | 回服务商后台重新复制匹配客户端的链接，刷新订阅。确认链接没复制残缺，套餐没有到期。 |
| 节点都有延迟，但浏览器打不开网站 | 确认代理已开启、当前策略组选中的不是「直连」。只保留一个代理客户端运行，换另一个节点再试。 |
| 所有节点都超时 | 刷新订阅，换 Wi-Fi 或手机热点交叉测试。同一服务商在两种网络下仍全超时，再查服务状态。 |
| 网页能开，某个应用不能用 | 先查该应用是否使用系统代理；如果只有一个服务报地区或账号错误，先看它的提示，不要把问题一律当作节点故障。 |
| 国内网页也变慢 | 切回规则模式，再查这类网站命中了直连还是代理。需要细调时看 [Clash 规则配置指南](/blog/clash-rules-config/)。 |
| iPhone 的 App Store 搜不到 App | 打开下面的官方商店页，先看所在地区是否上架、系统版本是否满足要求。 |

## 官方下载

* **电脑：** [Clash Verge Rev 下载与安装](https://www.clashverge.dev/) · [v2rayN 发布页](https://github.com/2dust/v2rayN/releases/latest)
* **安卓：** [Clash Meta for Android 发布页](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/latest) · [v2rayNG 发布页](https://github.com/2dust/v2rayNG/releases/latest)
* **iPhone／iPad：** [Clash Mi 官网](https://clashmi.app/) · [Shadowrocket 美区 App Store](https://apps.apple.com/us/app/shadowrocket/id932747118)
* **拿到 sing-box 格式：** [sing-box 官方客户端文档](https://sing-box.sagernet.org/clients/)。只有服务商明确给了 Hiddify 格式或指引，再去 [Hiddify 发布页](https://github.com/hiddify/hiddify-app/releases/latest)。

更详细的截图和系统设置：[电脑配置指南](/blog/how-to-vpn-on-computer/) · [手机配置指南](/blog/how-to-vpn-on-mobile/)。
