---
title: Bettbox 1.20.3 安卓更新：不用打开 App，怎么用快捷磁贴连接？
createTime: 2026/12/02 15:36:00
permalink: /blog/bettbox-android-quick-settings/
description: Bettbox 1.20.3 把安卓冷启动移到原生层。本文说明如何添加快捷磁贴、判断连接是否真的启动，以及安卓升级后磁贴无反应时该查什么。
tags:
  - Bettbox
  - Android
  - Mihomo
  - 科学上网
---

Bettbox 更新到 [**1.20.3**](https://github.com/appshubcc/Bettbox/releases/tag/v1.20.3) 后，安卓用户可以在下拉快捷设置里开关连接，不用先打开 Bettbox 主界面。这次最值得检查的，就是平时只按磁贴、很少进 App 的那条启动路径。

<!-- more -->

## 第一次先在 App 里连通

从 [Bettbox 官方最新版](https://github.com/appshubcc/Bettbox/releases/latest) 下载适合设备的 APK。不确定普通版、Standard 或设备架构，先看 [AFQKit 安装包对照](https://afqkit.com/tools/bettbox/)；不确定 APK 架构时，可选文件名带 `universal` 的通用包。升级前先备份配置，沿用原包型，不用先卸载旧版。

打开 Bettbox，选好已经导入的配置，启动一次。首次出现 Android 的 VPN 授权时，确认是 Bettbox 发起的再允许。先访问一个你平时用来核对连接的页面，确认配置本身能用，然后在 Bettbox 里断开。**不要把第一次授权留给磁贴**，否则磁贴没连上时，分不清是权限还是配置的问题。

## 把 Bettbox 加到下拉快捷设置

1. 下拉通知栏，展开快捷设置，找到编辑磁贴的入口。不同品牌可能用铅笔图标，或把「编辑」放在菜单里。
2. 把 **Bettbox** 拖到正在使用的磁贴区域，再退出编辑。启用某些速度显示选项后，磁贴也可能显示当前配置名。
3. 回到桌面，不再打开 Bettbox。点一下磁贴，等连接状态亮起，再确认 VPN 状态并打开刚才用来验证的页面。点第二次，确认连接停止。

想单独验证冷启动，可以在手机重启、解锁后，不打开 Bettbox 就点磁贴。若设备已设置「始终开启 VPN」或开机自动运行，先确认 Bettbox 没在后台自动连上，否则这一轮测到的是已运行状态，不是冷启动。**不要用系统设置里的「强行停止」代替重启**，它和正常退出不是同一回事。

## 磁贴点了没连上

| 现象 | 先查什么 |
| --- | --- |
| 找不到 Bettbox 磁贴 | 进入完整的磁贴编辑页，看看是否在未添加的列表里；旧磁贴无反应时可移除再添加。 |
| 直接打开 App 也连不上 | 先核对所选配置、VPN 授权，以及是否已有另一个 VPN 正在使用。 |
| 进 App 能连，重启后直接点磁贴不行 | 解锁后再试，记下手机型号、Android 版本、Bettbox 版本和日志；到 [官方 Issues](https://github.com/appshubcc/Bettbox/issues) 反馈时删掉订阅地址、密钥和节点凭据。 |

## 这次为什么不用先打开界面？

1.20.3 把 Android 的启动主流程放到原生层，界面通过 FFI 直接和 Mihomo 内核通信。[磁贴源码](https://github.com/appshubcc/Bettbox/blob/v1.20.3/android/app/src/main/kotlin/com/appshub/bettbox/services/BettboxTileService.kt) 显示，点磁贴会交给应用的开关逻辑；[启动代码](https://github.com/appshubcc/Bettbox/blob/v1.20.3/android/app/src/main/kotlin/com/appshub/bettbox/GlobalState.kt) 则在界面端插件未运行时走冷启动路径。用 Tasker 的读者也可以参考该版本的 [Android 控制入口](https://github.com/appshubcc/Bettbox/blob/v1.20.3/android/app/src/main/AndroidManifest.xml)，日常手动开关用磁贴就够了。

发布说明还写明移除了此前的 Android 16 升级兼容方案。这里核对的是发布包和源码，没在每种机型上复现；对自己那台手机，最有用的判断仍是重启后点一次磁贴，看看连接能不能起来。

有问题或建议，欢迎在评论区留言。
