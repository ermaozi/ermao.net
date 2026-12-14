---
url: /article/fanqiang-tools/index.md
description: >-
  按订阅格式与设备找到 Clash Verge Rev、Clash Mi、Shadowrocket、v2rayN 或 v2rayNG
  的官方下载与图解，分步处理导入失败、节点超时和连接异常。
---
服务商给的是 **Clash / Mihomo** 订阅，就按设备选软件。指定了小火箭或 v2rayNG，直接找同名客户端。

## Clash 订阅用哪个客户端？ {#电脑和手机分别装什么}

| 设备 | 官方下载 | 安装与配置 |
| --- | --- | --- |
| Windows | [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest) | [选 x64 或 ARM64](/article/0gematwc/#下载安装-直链与镜像) |
| Mac | [Clash Verge Rev](https://www.clashverge.dev/install.html) | [按芯片选包](/article/6vxkmmuh/) |
| Linux | [Clash Verge Rev](https://www.clashverge.dev/install.html) | [选 deb 或 rpm](/article/0gematwc/#下载安装-直链与镜像) |
| Android | [Clash Meta for Android](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/latest) | [选 APK、加订阅](/article/eh8f4n86/) |
| iPhone / iPad | [Clash Mi 美区商店](https://apps.apple.com/us/app/clash-mi/id6744321968) | [添加并选中配置](/blog/clashmi/) |

在 GitHub 下载时，展开 **Assets** 找安装包，跳过 **Source code** 源码压缩包。Mac 下载前先看“关于本机”，分清 Apple 芯片和 Intel 处理器。

**同一份订阅可以配不同软件。** 例如电脑装 Clash Verge Rev，安卓手机装 Clash Meta for Android。能否同时连接，先看套餐的设备限制。

想给家里的电视和多台设备一起用，再看[软路由全屋指南](/blog/softrouter/)。

## 按客户端名称找官方下载 {#官方下载}

* **小火箭**　用 iPhone 或 iPad 打开 [Shadowrocket 美区商店](https://apps.apple.com/us/app/shadowrocket/id932747118)。已经装好的，直接看[小火箭订阅教程](/article/z747kgjd/)。
* **v2rayN / v2rayNG**　两个名字只差一个 G。电脑选 [v2rayN](https://github.com/2dust/v2rayN/releases/latest)，安卓手机选 [v2rayNG](https://github.com/2dust/v2rayNG/releases/latest)。
* **sing-box**　拿到对应配置，按设备查 [sing-box 官方客户端列表](https://sing-box.sagernet.org/clients/)。如果服务商指定了 Hiddify，再打开 [Hiddify 发布页](https://github.com/hiddify/hiddify-app/releases/latest)。
* **服务商专用 App**　到服务商后台找下载入口和登录说明。如果没有提供订阅链接，先问清楚能不能用第三方客户端。

苹果设备还要核对系统版本和商店地区。按上面的美区商店说明，Clash Mi 最低需要 iOS / iPadOS 15，小火箭最低需要 iOS / iPadOS 13。其他地区以上架页面为准。

## 链接或文件该怎么导入？ {#从安装到连通}

* **订阅网址**　找客户端的“订阅”或“配置 → URL”。
* **单个节点分享链接**　找对应协议的“导入节点”。
* **本地 Clash YAML 文件**　在 Clash Verge Rev 里[新建本地配置](/article/0gematwc/#配置)。

订阅网址可能带有账户凭据，别发到评论区或陌生转换网站。还没有订阅，可以先读[订阅新手指南](/article/jichang-subscription-guide/)，需要比较价格再看[机场套餐汇总](/posts/vpn/)。

### 用 Clash 订阅试连一次

1. **导入配置。** Clash Verge Rev 打开“订阅”，粘贴链接并导入。安卓看[配置截图](/article/eh8f4n86/#配置)，iPhone 看[Clash Mi 导入步骤](/blog/clashmi/#第-1-步-把订阅链接导进去)。
2. **选中刚导入的配置。** 打开“代理”，在策略组里选一个节点。日常使用可以先选规则模式。
3. **打开连接。** 电脑先开系统代理，手机在客户端开启连接。系统代理让支持它的程序把请求交给客户端，规则模式决定这些请求走哪个节点或直接连接。

**怎样算连通了？** 打开原来访问失败的目标网站，再试一个平时能用的国内网站。两边都正常，再试你常用的 App。想知道目标网站实际走了哪个节点，看[连接记录里的链路](/article/0gematwc/#测试)。

## 连不上先查哪里？

| 卡在哪一步 | 先检查什么 |
| --- | --- |
| 商店搜不到应用 | 打开上面的商店链接，看提示是地区不提供还是系统版本过低。也可以从 [Clash Mi 官网](https://clashmi.app/)核对入口。 |
| 格式错误或列表为空 | 重新复制匹配客户端的完整订阅链接。已有配置时，选中它再刷新。 |
| 所有节点都超时 | 确认套餐没过期、流量没用完。换个网络再测，仍然全超时就查服务商公告。 |
| 能测出延迟，网页却打不开 | 核对连接开关和策略组选中的节点。只留一个代理客户端运行，换一个节点再试。 |
| 网页能开，只有一个 App 不通 | 先看有没有地区或账号提示。若程序不使用系统代理，再看 [Clash Verge Rev 的 TUN 说明](https://www.clashverge.dev/guide/quickstart.html)。 |
| 原本正常的网站也打不开 | 关闭刚才开启的代理，确认能否恢复。若只影响部分网站，切回规则模式，查看[哪些请求被分流](/blog/clash-rules-config/)。 |

完整图解见[电脑配置指南](/blog/how-to-vpn-on-computer/)、[手机配置指南](/blog/how-to-vpn-on-mobile/)和 [Clash Verge Rev 官方文档](https://www.clashverge.dev/)。
