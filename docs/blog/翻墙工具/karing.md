---
title: Karing 使用教程，两家机场都有「香港 01」，怎么分清？
createTime: 2026/12/17 21:09:11
updateTime: 2026/12/24 13:47:45
pageClass: reader-page
permalink: /blog/karing/
tags:
  - Karing
  - 科学上网
  - 机场订阅
  - Android
  - iOS
description: Karing 怎么导入两条机场订阅，怎样确认选中了哪家的节点？对照界面截图找备注、延迟检测和更新配置的入口，分清流量刷新和节点更新。
---

假如你买了一份月付套餐，又买了个[不限时流量包](/posts/vpn/#one-time-airport-plans)备用。两家机场都给了个「香港 01」，点完以后，扣的是哪一家的流量？

用 Karing 的话，回主屏看一眼**「当前配置」**。要是这里显示的名字你也不认识，咱们先给这两条订阅改个名。

<!-- more -->

<ToolGuideHeader tool="karing" />

还没装好软件的，点上面的下载按钮，或者直接看[各系统该下哪个包](#karing-下载哪个包)。

## 给两条订阅起个名字 {#把两家机场分开-一家加一次}

已经导入过的同学，点「我的配置」，在机场名字下面找那支小铅笔，点进去改「备注」就行。[下面这张图](#karing-profile)里，第 2 个红框从右往左数第二个就是。

头一次用，先去机场后台[复制订阅地址](/article/jichang-subscription-guide/)。电脑上原来用 Clash 的，那条订阅就可以拿来试。Karing 也支持 sing-box 和 V2Ray 订阅。

1. 点左上角的设置，找到「添加配置」，选「添加配置链接」。
2. 把第一家的链接粘到大框里，下面的「备注」填 **月付**。点右上角带加号的按钮，回「我的配置」展开「月付」，看看节点有没有出来。
3. 再去第二家复制订阅，按刚才的办法单独加一次，备注填 **备用**。

## 这次想用「备用」的香港节点

点主屏下方的服务器名，进「选择服务器」。展开「备用」这一组，点**组名旁边**的闪电，等几秒钟。挑一个能连上的节点，比方说「香港 01」，点一下。

<div class="guide-pair">
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/karing-add.png" width="320" height="550" alt="Karing 添加配置链接页面，链接填大框，备注填在下面，右上角保存" loading="lazy" decoding="async">
<figcaption>在「备注」里填月付或备用。<a href="https://karing.app/quickstart">Karing 官方图解</a></figcaption>
</figure>
<figure class="guide-shot phone">
<img src="/img/fanqiang-tools/guides/karing-server.png" width="320" height="575" alt="Karing 电脑版选择服务器页面，在分组名右侧点闪电，节点旁显示毫秒数" loading="lazy" decoding="async">
<figcaption>看红箭头，点这一组的闪电。<a href="https://karing.app/quickstart">官方电脑版示例</a></figcaption>
</figure>
</div>

图里的分组叫 `reclash`，换到咱们这里就是「备用」。右边有个红三角的，点一下能看具体报错。想交给 Karing 自己挑，就选回「自动选择」。

回主屏打开连接开关。手机第一次用，确认是 Karing 申请添加 VPN，再点允许。电脑上用浏览器的同学，记得打开「系统代理」。

再看开头那个问题。**节点名字没变，「当前配置」从「月付」变成了「备用」**，说明这回选到了第二家。可具体到某个网站，还得看看它走的是哪条线路。

比如你想知道打开这篇文章用的是哪家机场，刷新一下网页，回到 Karing 主屏，点运行信息里的连接数，搜 `www.ermao.net`。如果这条记录写着直连，刚才换的两个「香港 01」都没用上。用完回主屏点开关断开就行。

## 机场加了节点，怎么刷新了还没有？

「备用」加了条新线路，可你这会儿正用着「月付」。不用切来切去，直接去「我的配置」，找到「备用」，点它下面**小钟表旁边的日期**。

<figure class="guide-shot phone" id="karing-profile">
<img src="/img/fanqiang-tools/guides/karing-update.png" width="562" height="969" alt="我的配置里第 2 个红框有更新时间和编辑按钮，第 3 个框里是流量与到期时间" loading="lazy" decoding="async">
<figcaption>更新节点看第 2 个框。第 3 个框是套餐用量。<a href="https://karing.app/app-manual/my-profiles">Karing 官方界面说明</a></figcaption>
</figure>

点第 2 个框里的日期，等它转完，再展开这一组找新节点。点第 3 个框最右边的圆箭头，只会刷新流量。机场没提供用量信息，这一行也可能没有。

要更新的正好是手里用着的这条，点主屏的「当前配置」。弹出「刷新流量」和「更新配置」两个选项时，选 **更新配置**。不同版本的按钮位置略有变化，认准这几个字就行。

如果你当初用「导入配置文件」选了手机里的一份 `.yaml` 文件，那就没有网址可以去更新。回机场后台拿一条订阅链接，按[前面的步骤](#把两家机场分开-一家加一次)加进去。已有链接，更新时报 `403`，先查套餐有没有过期、订阅地址有没有重置。地址换过了，点图里的铅笔改。给别人发截图，记得把链接和二维码遮住。

## Karing 下载哪个包？

iPhone 和 iPad 点上面的 App Store，认准开发者 **Supernova Nebula LLC**，需要 iOS 或 iPadOS 15 及以上。其他设备点 GitHub 下载，展开 `Assets`，对照文件名的后半截找。Mac 的最低系统要求参见 [官方版本说明](https://github.com/KaringX/karing/releases/tag/v1.2.29.3210)，旧系统先别覆盖正常运行的旧版。

| 设备 | 安装包 |
| --- | --- |
| 安卓手机 | 现在的 64 位 ARM 手机选 `arm64-v8a.apk`，旧的 32 位 ARM 手机选 `armeabi-v7a.apk` |
| Windows | x64 电脑选 `windows_x64.exe` |
| Mac（当前正式版要求 macOS 13 或更新版本） | M 系列和 Intel 都选 `macos_universal.dmg`，打开后把 Karing 拖进「应用程序」 |
| Linux | x86_64 电脑看 `linux_amd64`，Ubuntu、Debian 选 `.deb`，Fedora 选 `.rpm` |

[Karing 主屏上各个数字的意思](https://karing.app/app-manual/home) · [能导入哪些配置](https://karing.app/app-manual/add-profiles) · [换到 Hiddify 怎么选节点](/blog/hiddify/)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
