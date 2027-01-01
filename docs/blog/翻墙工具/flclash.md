---
title: FlClash 下载与使用教程（安卓、Windows、Mac 和 Linux）
createTime: 2026/12/17 21:10:19
updateTime: 2026/12/18 08:26:08
permalink: /blog/flclash/
pageClass: reader-page
description: FlClash 安卓 APK、Windows、Mac 和 Linux 安装包怎么选，Clash 订阅和 YAML 文件分别从哪儿导入。用「请求」查网页走了哪个节点，排查更新后节点变少、浏览器没走代理的问题。
tags:
  - FlClash
  - Clash
  - Android
  - 科学上网
---

同一个机场，手机上能看 YouTube，换到电脑上，节点也有，延迟也测得出来，怎么连首页都打不开？

先到 FlClash 的「仪表盘」看一眼，**电脑上开了「系统代理」没？** 测延迟是 FlClash 自己去连节点，哪怕浏览器没走代理，也一样能测出延迟。安卓手机上对应的开关叫「VPN」。

<!-- more -->

<ToolGuideHeader tool="flclash" />

## FlClash 下载哪个文件？

打开上面的 GitHub 发布页，往下翻到 **Assets**。文件名中间的版本号会变，认准后半截就行。

| 设备 | 文件名里找 |
| --- | --- |
| 大部分安卓手机 | `android-arm64.apk` |
| Windows，Intel 或 AMD 处理器 | `windows-amd64-setup.exe` |
| Windows，骁龙等 ARM 处理器 | `windows-arm64-setup.exe` |
| Mac，苹果 M 系列芯片 | `macos-arm64.dmg` |
| Mac，Intel 处理器 | `macos-amd64.dmg` |
| Linux | 先分 `amd64` 和 `arm64`，再按发行版选 `.deb`、`.rpm` 或 `.AppImage` |

**Intel 的电脑也选 `amd64`**，这个名字指的是 x86 的 64 位架构。Windows 想免安装就下 `portable.zip`，整个解压后再运行。Mac 打开 DMG，把 FlClash 拖到「应用程序」。

安卓手机容易下错包。[0.9.7 的发布页](https://github.com/concord-net/FlClash/releases/tag/v0.9.7)列了三个 APK，`armv7` 给 32 位 ARM 系统用，`amd64` 给 x86_64 设备用，常见的 64 位 ARM 手机下 `arm64`。这一版没有通用包。iPhone 用 [Clash Mi](/blog/clashmi/) 也能导入 Clash 订阅。

## 导入订阅，选中刚加的配置

1. 登录机场后台，找「复制 Clash 订阅」。如果只看到登录账号和密码，先看看[订阅地址在哪里找](/article/jichang-subscription-guide/)。
2. 回 FlClash，点 **「配置」→「添加配置」→「链接」**。把完整地址粘到「链接」里，名称可以写机场名，点「提交」。
3. 等列表里出现这条配置，**点一下它**。检查选中标记是不是在它旁边，再打开「代理」看看节点。还显示上一家的节点，就回这一步。

有好几家的订阅要一起加，点「从链接导入」里的「批量导入」，一行放一条。已经加过的链接会自动跳过。机场通知你更新节点，在原来那条配置的菜单里点 **「同步」** 就行。

拿到的是 `.yaml` 文件？第二步点「文件」就行。本地文件没有订阅地址，以后机场换了节点，得再拿一份新文件。

## 怎么选节点、打开代理？

在「仪表盘」里把「出站模式」选成「规则」。到「代理」里找能手动选择的代理组，点一下想用的节点。组名跟着订阅走，有的叫「节点选择」，有的直接叫 `Proxy`。

**电脑上**，回「仪表盘」启动，打开「系统代理」。用 Chrome 或 Edge 新开一个标签页，试试刚才打不开的网站。能用了，旁边的 TUN 就让它关着。用完先关「系统代理」，再暂停 FlClash。

**安卓手机**，回「仪表盘」，打开 VPN，点启动。第一次会弹出系统的 VPN 连接请求，确认是 FlClash 发起的再允许。如果以前用过别的代理软件，先断开原来的 VPN。

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/flclash-dashboard.png" width="2400" height="1500" alt="FlClash 仪表盘，左侧电脑已开启 System proxy、关闭 TUN，右侧手机的 VPN 显示 Enabled" loading="lazy" decoding="async">
<figcaption>电脑看左侧的 System proxy，手机看右下角的 VPN。图中是 <a href="https://github.com/concord-net/FlClash/blob/v0.9.6/README.md">FlClash 官方演示数据</a>。</figcaption>
</figure>

## 看看这个网页到底走了哪个节点

再看上图电脑左下角。Safari 打开 YouTube，走的是美国节点。往下数到 Spotify，走的却是香港节点。如果你想给 Spotify 换条线路，该去哪个组里改？

打开 FlClash 的 **「请求」→「连接」**，切回 Spotify，找一首没听过的歌点播放。回到连接列表里，找刚才开始下载的那条记录。上图里播放音乐用的域名是 `audio-fa.scdn.co`，只搜 `spotify.com` 还真找不到这一条。

点开记录，看 **「链路」**。假如里面经过了「流媒体」组，就到「代理」里改「流媒体」这一组。换好以后，再放一首新歌，看看新连接用的哪个节点。已经缓冲好的那一段，来回拖进度条也未必会重新下载。

查网页也一样。刷新网页，按域名找刚才的连接。碰到 YouTube 首页打得开、视频却一直转圈，点一下播放再去看。送视频过来的域名往往和首页不一样。

- **链路里写着 `DIRECT`**，说明这次是直连。看看命中了哪一条[分流规则](/blog/clash-rules-config/)，这条规则指定直连的话，换哪个节点都一样。
- **新开几个网页都没记录**，电脑上检查「系统代理」和浏览器自己的代理设置。安卓手机如果只有一个 App 没记录，到「访问控制」里看看有没有把它排除。

看连接记录用不着安装证书。截图发给别人之前，记得遮住自己的访问记录、IP 和订阅地址。

## 更新以后，订阅里怎么少了几个节点？

先回「配置」，核对选中的是哪一条，点「同步」看有没有报错。如果手机和电脑用的是同一条订阅，只有刚升级的那台少了节点，再到那台设备的「仪表盘」找 **「配置警告」**。

从 [0.9.6](https://github.com/concord-net/FlClash/releases/tag/v0.9.6) 开始，FlClash 换用了 Concord 内核。原来的 Clash 配置仍然可以导入，遇到暂不支持的选项，有时会跳过那一项，其他节点照常加载。比如老配置里的 `relay` 组，就可能碰到这种情况。

[0.9.7 的更新说明](https://github.com/concord-net/FlClash/releases/tag/v0.9.7)还提到，如果规则或映射出口指向配置中不存在的代理，新版会拒绝应用配置，而不是静默改用直连。遇到这种报错，先检查报错指向的代理名称是否与实际配置一致，不要为消除报错随意改成 `DIRECT`。

先看警告里写的是哪个组、哪个选项，再对照 [Concord 兼容说明](https://github.com/concord-net/concord/blob/main/docs/compatibility.md)。如果用的是机场提供的配置，把那条提示里涉及账号和节点的信息遮住，问客服有没有适配的订阅。原来能用的配置先留着。

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
