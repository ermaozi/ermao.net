---
url: /article/fanqiang-tools/index.md
description: >-
  把我之前写的电脑和手机翻墙教程整理到一起，附 Clash Verge Rev、Clash Meta for Android、Clash
  Mi、小火箭、v2rayN、v2rayNG 的官方下载地址。
---
之前写了好几篇 Clash 的使用教程，Windows 上用的是 Clash Verge Rev，安卓手机上用的是 Clash Meta for Android，到了苹果手机上又换成了 Clash Mi。

名字里都带个 Clash，结果连添加订阅的地方都不一样。索性把下载地址和之前写的教程放到一块儿，省得大家在博客里翻来翻去。

## Clash 下载及使用教程 {#电脑和手机分别装什么}

点中间的软件名下载，右边是对应的图文教程。

| 设备 | 官方下载 | 安装与配置 |
| --- | --- | --- |
| Windows | [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest) | [选 x64 或 ARM64](/article/0gematwc/#下载安装-直链与镜像) |
| Mac | [Clash Verge Rev](https://www.clashverge.dev/install.html) | [按芯片选包](/article/6vxkmmuh/) |
| Linux | [Clash Verge Rev](https://www.clashverge.dev/install.html) | [选 deb 或 rpm](/article/0gematwc/#下载安装-直链与镜像) |
| Android | [Clash Meta for Android](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/latest) | [选 APK、加订阅](/article/eh8f4n86/) |
| iPhone / iPad | [Clash Mi 美区商店](https://apps.apple.com/us/app/clash-mi/id6744321968) | [添加并选中配置](/blog/clashmi/) |

打开 GitHub 往下拉，展开 `Assets` 就能看到安装包了。安卓手机下载 `.apk` 文件，搞不清楚选哪个就找文件名里带 `universal` 的。最下面两个 `Source code` 是源码，下载下来也装不了。

Mac 上点左上角的苹果图标，打开 `关于本机` 看一眼。写着 Apple M 系列的就下 Apple 芯片版，写着 Intel 的下 Intel 版。

## 小火箭和 Clash Mi {#\_4-shadowrocket-iphone-上经典的小火箭}

小火箭在 App Store 里叫 [Shadowrocket](https://apps.apple.com/us/app/shadowrocket/id932747118)。已经买过的同学接着用就好了，机场后台如果有小火箭的订阅按钮，就点那个，具体操作看[小火箭使用教程](/article/z747kgjd/)。

写 [Clash Mi 教程](/blog/clashmi/)那会儿，我手机上已经换用这个软件一个来月了。它是免费的，手里正好有 Clash 订阅的话可以试试。[官网](https://clashmi.app/)上也有下载地址。

表里的 Clash Mi 和这里的小火箭，我放的都是美区 App Store 的链接。手里还有老 iPhone、iPad 的可以留意一下，Clash Mi 要求 iOS 或 iPadOS 15 及以上，小火箭则是 13 及以上。

## v2rayN 和 v2rayNG {#官方下载}

点开这两个下载页，都写着 2dust。安卓手机上要装的是名字后面多了个 G 的那个。

| 电脑 | 安卓手机 |
| --- | --- |
| [v2rayN](https://github.com/2dust/v2rayN/releases/latest) | [v2rayNG](https://github.com/2dust/v2rayNG/releases/latest) |

用 sing-box 的可以直接去 [sing-box 官网](https://sing-box.sagernet.org/clients/)找对应的客户端。[Hiddify 的安装包](https://github.com/hiddify/hiddify-app/releases/latest)也在 GitHub 上。

有的机场只给了自家 App 的下载地址和登录账号。后台翻遍了都找不到订阅链接的话，问一下客服支不支持第三方客户端。

## 同一个订阅，电脑和手机上分别怎么填 {#从安装到连通}

举个例子，家里的电脑装了 Clash Verge Rev，手机上装的是 Clash Mi。假如机场后台有个 `复制 Clash 订阅` 的按钮，两边都可以用它复制出来的那条链接。至于能不能同时用，就得看你买的套餐限制几台设备了。

电脑上打开 Clash Verge Rev，点左边的 `订阅`，把链接粘贴进去，点 `导入`。如果下载下来的是个 `.yaml` 文件，就在这个页面点 `新建`，类型选 [`本地`](/article/0gematwc/#配置)。手里只有单个节点分享链接的，得找支持它的客户端导入节点。

到了 iPhone 上，打开 Clash Mi，点底下的 `我的配置`，再点右上角的 `+`，选 [添加配置链接](/blog/clashmi/#第-1-步-把订阅链接导进去)。安卓手机用 Clash Meta for Android 的同学，点 [配置](/article/eh8f4n86/#配置) 右上角的 `+`，选 `URL` 就行。

保存完记得点一下刚添加的配置。尤其是之前用过别家机场的，导入了新的，还选着旧的，打开 `代理` 一看，还是原来那几个节点。

手机上回到首页开启连接。电脑上到 `代理` 里选个节点，模式选 `规则`，再把 `系统代理` 打开。

Clash Verge Rev 里还有个挺好用的地方。打开[连接](/article/0gematwc/#测试)，放在一边，浏览器里刷新一下刚才打不开的网页。找到这个域名，看看 `链路` 里写的是哪个节点，还是直接写着 `DIRECT`。动作慢了翻一下 `已关闭`，刚才那条记录可能已经跑到那边去了。节点测速那一栏的几十毫秒可看不出这些。

网页能打开，单独某个软件在这里一条记录都没有，可能是它没走系统代理，可以看一下官方的 [TUN 说明](https://www.clashverge.dev/guide/quickstart.html)。有记录却走错了节点的，我另外写过一篇 [Clash 分流规则](/blog/clash-rules-config/)。

## 其他几篇教程

只下载软件，打开里面一个节点都没有是正常的。订阅是怎么回事我在[这篇文章](/article/jichang-subscription-guide/)里单独写过，各家机场的套餐和价格放在[机场推荐](/posts/vpn/)里。订阅链接自己留好，别贴到评论区。

[电脑翻墙教程](/blog/how-to-vpn-on-computer/) · [手机翻墙教程](/blog/how-to-vpn-on-mobile/) · [Clash Verge Rev 官方文档](https://www.clashverge.dev/)

家里还有电视、平板，懒得挨个装软件的同学，可以折腾一下[软路由](/blog/softrouter/)。
