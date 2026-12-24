---
title: Bettbox 安卓使用教程，怎么把连接开关放到下拉菜单里？
createTime: 2026/12/02 15:36:00
updateTime: 2026/12/24 13:47:45
permalink: /blog/bettbox-android-quick-settings/
pageClass: reader-page
description: 在安卓下拉菜单里添加 Bettbox 快捷磁贴，点一下连接，再点一下断开。讲清磁贴为什么变成了机场名、点了怎么没反应，以及 APK 怎么选、Clash 订阅往哪儿填。
tags:
  - Bettbox
  - Android
  - Mihomo
  - 科学上网
---

把 Bettbox 拖到蓝牙旁边，过一会儿再看，怎么 Bettbox 没了，原来的位置多了个机场名？

开了「网速通知」的同学，去 Bettbox 的「配置」里看一眼。下拉菜单里显示的，就是你当初给这份配置起的名字。**还在原来那个位置，点它就行。**

<!-- more -->

<ToolGuideHeader tool="bettbox" />

## 把 Bettbox 加到下拉快捷设置

手机上已经能用 Bettbox 了，跟着下面这三步来。还没装的同学，先去[挑个安装包](#bettbox-下载哪个安装包)，导入订阅，在 App 里连上一次再回来。

1. 从手机顶部往下拉两次，把 Wi-Fi、蓝牙、手电筒那一排开关全部展开。安卓把这些小方块叫做「磁贴」。
2. 点铅笔图标或「编辑」，往下翻到还没添加的那一栏。找到 **Bettbox**，点旁边的「＋」。有的手机得按住它，直接拖上去。
3. 把它放到前几个位置，退出编辑。收起菜单，再往下拉一次，看看能不能直接看到它。还得翻到第二页才能找到，就再往前挪一挪。

按一下连接，用完再按一下断开。想从香港节点换到日本节点，还是得进 Bettbox 的「代理」里选。**磁贴管开关，选哪个节点还得看 App 里的设置。**

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/bettbox-android-tile-states.png" width="1110" height="390" alt="Android 快捷设置中 VPN 磁贴从左到右为开启、关闭和暂时不可用" loading="lazy" decoding="async">
<figcaption>从左往右看，开、关、暂时不可用。图为 <a href="https://developer.android.com/develop/ui/views/quicksettings-tiles?hl=zh-cn">Android 开源项目的通用示例</a>（<a href="https://developer.android.com/license">内容许可</a>）。在手机上找 Bettbox 或当前配置名。</figcaption>
</figure>

点过一次，变成图里最右边那样，先等一下。Bettbox 正在启动或停止的时候，会把磁贴设成[暂时不可用](https://github.com/appshubcc/Bettbox/blob/v1.20.4/android/app/src/main/kotlin/com/appshub/bettbox/services/BettboxTileService.kt)。还有个小细节，**一秒内连按两下，第二下会被忽略**。等状态变了再点。

开头说的那个机场名也可以自己改。比如有两份订阅，分别起名叫「常用」和「备用」，下拉一看就知道现在用的是哪一份。手机上只显示图标的话，看看自己的系统能不能在[编辑快捷设置](https://support.google.com/android/answer/9083864?hl=zh-Hans)时把磁贴拉宽。

## Bettbox 下载哪个安装包？

在 [GitHub 最新正式版](https://github.com/appshubcc/Bettbox/releases/latest) 展开 `Assets`，搜 `android`。普通安卓手机导入 Clash 订阅，认准下面两个文件名的末尾就够了。

| 手机 | 选这个 |
| --- | --- |
| 现在常见的 64 位 ARM 手机 | `android-arm64-v8a.apk` |
| 不清楚手机是什么处理器 | `android-universal.apk` |

**怎么还有个 `standard`？** 打个比方，同样是通用包，`android-universal.apk` 和 `android-standard-universal.apk` 都能适配多种处理器。后一个还把 [EasyTier、Tailscale、ZeroTier 等组网功能](https://github.com/appshubcc/Bettbox/blob/v1.20.4/setup.dart)编进去了。只为了加个快捷开关，下载前一个就行。

当前正式版要求 Android 8.0 或更新版本。也可以到 [AFQKit 下载页](https://afqkit.com/tools/bettbox/) 按设备选包。给原来的 App 升级，先备份配置，沿用原来的包型，别急着卸载。

::: details 电脑也装 Bettbox，下载哪个文件？

- Windows 上常见的 Intel、AMD 电脑选 `windows-amd64-setup.exe`，ARM 电脑选 `windows-arm64-setup.exe`。老电脑遇到指令集不兼容，在上面「GitHub 下载」的文件列表里找 `Compatible` 版。
- Mac 的 M 系列芯片选 `macos-arm64.dmg`，Intel 选 `macos-amd64.dmg`。
- Linux 按发行版和架构选 `.deb`、`.rpm` 或 `.AppImage`。

电脑上导入订阅的步骤和手机一样。用浏览器试的时候，打开「系统代理」，用完记得关掉。

:::

## 导入 Clash 订阅

1. 到机场后台点「复制 Clash 订阅」。有好几个复制按钮，先看[订阅链接的区别](/article/jichang-subscription-guide/)。
2. 打开 Bettbox，点「配置 → 添加配置 → URL」。如果看到的是「添加节点」，先切回「配置」列表。
3. 「名称」填个好认的，比如前面说的「常用」，「URL」粘贴刚才复制的地址。普通订阅的 **「Age 私钥」留空**，点「保存」。
4. 回到列表，点一下「常用」。打开「代理」，在能手动选择的代理组里挑个节点。

拿到的是 `.yaml` 文件，第二步选「文件」。以后机场换了节点，用链接导入的可以在「配置」里更新，导入文件的得重新拿一份。

## 第一次先在 App 里连通

回「首页」点启动。第一次会弹出安卓的 VPN 连接请求，确认是 Bettbox 发起的再允许。

在浏览器里打开一个平时要走代理的网页。能打开，回到 Bettbox 断开连接。现在回到桌面，[在下拉菜单里加上磁贴](#把-bettbox-加到下拉快捷设置)，用它连上，再刷新同一个网页。

为什么还得先进一次 App？要是系统还没给 Bettbox 授权，直接点磁贴，[后台启动会卡在 VPN 权限这一步](https://github.com/appshubcc/Bettbox/blob/v1.20.4/android/app/src/main/kotlin/com/appshub/bettbox/ColdStart.kt)。这时候换哪个节点都没用。

## 磁贴点了没连上

先打开 Bettbox，试一下首页的启动按钮。

- **在 App 里也连不上。** 看看刚导入的配置选中了没有，手机上有没有别的 VPN 在用。之前用过另一个客户端，切回来时留意系统有没有重新询问 VPN 权限。
- **磁贴亮了，网页没打开。** 在「代理」里换一个节点，再试刚才那个网页。都不行的话，到机场后台看看剩余流量、有效期，再更新一次订阅。
- **在 App 里能连，旧磁贴一直没反应。** 进快捷设置的编辑页，把原来那个磁贴移出去，再加回来。这里删掉的是下拉菜单里的开关，订阅还在。

要是**只有重启手机以后的第一次连不上**，下次重启时，解锁，等网络恢复，先看它有没有自动连接。已经连上了，再按一次当然就断了。

没自动连的话，先别打开 Bettbox，直接按磁贴。要是这样连不上，进 App 启动一次、断开，再按磁贴却能连上，把这两个结果一起写进[官方 Issues](https://github.com/appshubcc/Bettbox/issues)，再附上手机型号、安卓版本和 Bettbox 版本。截图里的订阅链接、二维码和节点凭据记得遮住。

## 这次为什么不用先打开界面？

最初写这篇文章的时候，[Bettbox 刚更新到 1.20.3](https://github.com/appshubcc/Bettbox/releases/tag/v1.20.3)。那次更新把安卓启动的主要工作挪到了原生层。

翻一下 [1.20.4 的开关代码](https://github.com/appshubcc/Bettbox/blob/v1.20.4/android/app/src/main/kotlin/com/appshub/bettbox/GlobalState.kt)，能看到两条路。界面端的插件在运行，就交给它处理。插件还没起来，就走 `ColdStart.start()`。这也是上面让大家重启以后，先别点开 Bettbox 的原因。

别拿设置里的「强行停止」代替重启，安卓对应用的后台启动限制有区别。平时手动开关用磁贴就够了，想配 Tasker 的同学可以接着看[官方 Android 控制入口](https://github.com/appshubcc/Bettbox/blob/v1.20.4/android/app/src/main/AndroidManifest.xml)。

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
