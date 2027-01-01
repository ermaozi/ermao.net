---
title: Hiddify 下载安装和使用教程，导入订阅后在哪儿选节点？
createTime: 2026/12/17 21:10:13
updateTime: 2026/12/18 08:14:30
pageClass: reader-page
permalink: /blog/hiddify/
tags:
  - Hiddify
  - 科学上网
  - 机场订阅
  - Windows
  - Android
  - iOS
description: Hiddify 加入订阅以后找不到节点？对照首页和代理列表截图，看看怎么切换配置、挑节点、测延迟和更新订阅。附手机和电脑下载选包方法。
---

Hiddify 里明明加了几十个节点，点开首页上面那张卡片，怎么就一个？

上面列的是你加过的订阅。**先点中间的「点击连接」，等连上以后，再点大按钮下面那张卡片。** 机场给的节点都在那儿。

<!-- more -->

<ToolGuideHeader tool="hiddify" />

## 先连一次，再挑节点

[还没找到安装包](#手机上装哪个-电脑上呢)的同学可以先翻到最后。装好了，点[首页右上角的加号](#复制的是订阅-还是一个节点)把订阅导进去。接下来咱们看这两张图。

<div class="guide-pair">
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/hiddify-home.webp" width="540" height="960" alt="Hiddify 首页，第 1 处显示所选订阅，第 2 处是点击连接按钮" loading="lazy" decoding="async">
<figcaption>① 选订阅，② 连接。<a href="https://hiddify.com/app/How-to-use-Hiddify-app/">Hiddify 官方首页截图</a></figcaption>
</figure>
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/hiddify-proxies.webp" width="540" height="960" alt="Hiddify 节点列表，第 3 处是自动选择，第 4 处是闪电，第 5 处可改变排序" loading="lazy" decoding="async">
<figcaption>③ 自动选择，④ 测延迟，⑤ 排序。<a href="https://hiddify.com/app/How-to-use-Hiddify-app/">官方节点列表示例</a></figcaption>
</figure>
</div>

第一张图是官方手册里 5.5.6 的英文界面。你手机上如果是中文，`Tap to connect` 就是「点击连接」。第一次点，手机会问能不能添加 VPN，确认是 Hiddify 再允许。

有个地方图上没画出来。等按钮变绿、显示「已连接」以后，**它下面才会多出一张「当前代理」卡片**。点这张卡片，就到了第二张图。

举个例子，现在选中的是 ③ 那一行 `Auto`，旁边写着 96。想看看换条线路会不会快一点，点右下角的闪电 ④，等右边那一列数字变了，再点右上角的 ⑤，按延迟排序。

闪电上面还有个像仪表盘的按钮。那个才是「测速」，会真的上传、下载数据。手机正用流量，看看延迟就行，别挨个儿测速。

想固定用某个节点，在列表里点一下它的名字。回首页看「当前代理」，再新开一个标签页试试刚才打不开的网址。**96 的单位是毫秒，光看这个数字，猜不出来视频会不会卡。** 用完点中间的大按钮断开，想让软件自己挑节点就选回 `Auto`。

## 复制的是订阅，还是一个节点？

点机场后台的「复制订阅」，拿到的往往是一整组节点。点「香港 01」后面的小图标，复制到的可能就这一条。两种都能从剪贴板导入，所以只看导入成功的提示还真分不出来。

回到 Hiddify 首页，点右上角的 `＋`。如果第一次打开是英文界面，可以对着这一排按钮找。

| 手里有什么 | 选哪一个 |
| --- | --- |
| 复制好的[订阅地址](/article/jichang-subscription-guide/) | 剪贴板（Clipboard）。想自己起个名字，选「手动」（Manually），填名称和 URL，点「添加」 |
| 电脑屏幕上的订阅二维码 | 二维码（QR code），用手机扫一下 |
| 手机上的 `.yaml`、`.json` 或 `.ovpn` 配置 | 文件（File），选中刚才下载的配置 |
| `vless://`、`vmess://` 开头的单个节点 | 剪贴板（Clipboard）。以后机场换了这个节点，还得重新导入 |

Clash、Clash Meta、V2Ray 和 sing-box 订阅都可以试。[5.9.15 官方更新说明](https://github.com/hiddify/hiddify-app/releases/tag/v5.9.15)还列出了 OpenVPN 的 `.ovpn` 文件和 `ovpn://` 链接支持；配置文件应从你自己的服务提供方取得。遇到「无效的 URL」，看看是不是把「订阅地址」四个字也复制进来了。如果复制的是浏览器地址栏里的登录页、套餐页网址，回去找一下「复制订阅」。

有的同学打开的是 Hiddify 面板的个人页面。点网页中间的连接按钮，选 **HiddifyApp**，可以直接唤起客户端。没跳转的话，在同一个窗口点 **Copy Link**，回 App 再选「剪贴板」。

## 机场换了线路，原来的订阅要删吗？

地址没换，点第一张图里 **① 最左边的双箭头**，就能重新下载节点列表。第二张图里的闪电按多少次，都只会重测已有节点的延迟。

如果机场重置过地址，用新的再添加一次，确认能连再处理旧的。点订阅名就能在两份配置之间切换。给客服发截图，记得遮住订阅地址和二维码。

两份订阅想一起留着，点上面换机场，点下面换节点。想把两家的节点放到同一个列表里挑，可以看看 [Karing 怎么给机场分组](/blog/karing/)。

## 电脑上显示已连接，浏览器却没反应

点首页的「快速设置」，看看「服务模式」里选的是哪一个。5.9.15 的电脑端默认使用 VPN 模式，需要管理员授权时会弹出提示；没授权成功，先确认实际开启的模式。电脑上的「系统代理」和「代理」只差两个字，用起来却不一样。

- **代理**　Hiddify 在电脑上开了个本地代理端口。浏览器或其他软件得自己填好代理地址和端口，才能用上它。
- **系统代理**　平时用浏览器的，先试这个。跟随系统代理设置的软件就能用。选好后重新连接，再打开同一个网页看看。
- **VPN**　有些软件压根不读电脑的系统代理设置，可以再看[官方的电脑端说明](https://hiddify.com/app/How-to-use-Hiddify-app/)。用这种模式可能要额外授权，先检查有没有其他 VPN 同时运行。

## 手机上装哪个？电脑上呢？

iPhone、iPad 点上面的 App Store。商店里叫 **Hiddify Proxy & VPN**，开发者是 Holistic Resilience，需要 iOS 或 iPadOS 15.5 及以上。

其他设备点 GitHub 下载，在 `Assets` 里找安装包。

- **安卓**　常见的 64 位 ARM 手机下 `Hiddify-Android-arm64.apk`。拿不准就下 `Hiddify-Android-universal.apk`，文件大一点。
- **Windows**　x64 电脑用 `Hiddify-Windows-Setup-x64.exe`。免安装版找带 `Portable` 的 ZIP，整个文件夹解压后再运行。
- **Mac**　M 系列和 Intel 都下 `Hiddify-MacOS.dmg`，打开后把 Hiddify 拖进「应用程序」。
- **Linux**　Ubuntu、Debian 找 `.deb`，Fedora 找 `.rpm`，再按电脑架构选 `x64` 或 `arm64`。

[官方安装包说明](https://hiddify.com/app/How-to-install-Hiddify-app/) · [Hiddify 官方操作手册](https://hiddify.com/app/How-to-use-Hiddify-app/)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
