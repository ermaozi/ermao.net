---
title: "小主机安装 OpenWrt：选择 x86 镜像、写盘与启动"
createTime: '2024/10/14 19:35:47'
updateTime: '2026/12/16 09:51:23'
permalink: /article/9zktdhyx/
tags:
  - openwrt
  - 路由器
  - 软路由
  - 刷机
description: "用备用盘在 x86-64 小主机上安装 OpenWrt，核对 UEFI 或传统 BIOS、验证 SHA-256、确认写盘目标并保留原系统。"
---

这篇适用于可从 U 盘或可拆卸磁盘启动的 **x86-64 小主机**。第一次装，建议先写一只空 U 盘，用启动菜单试跑，确认网口和后台都正常；原系统盘先留着。R2S、R4S 等 ARM 设备不走这个流程，去 [OpenWrt 设备表](https://openwrt.org/toh/start)按完整型号找安装方法。

<!-- more -->

<span id="一句话流程"></span>
<span id="准备工作"></span>
<span id="下载openwrt固件与写盘工具"></span>
<span id="下载openwrt固件"></span>
<span id="下载写盘工具"></span>

## 选对镜像并校验

1. 记录小主机当前的启动模式（UEFI 或传统 BIOS），准备一只可清空的 U 盘、一台写盘用的电脑、显示器和网线。
2. 在 [OpenWrt Firmware Selector](https://firmware-selector.openwrt.org/?id=generic&target=x86%2F64)选择 **Generic x86/64** 的稳定版。UEFI 选 **COMBINED-EFI (EXT4)**；传统 BIOS 选 **COMBINED (EXT4)**。两种都包含可启动所需分区，不选只含根文件系统的 ROOTFS。已装 OpenWrt、只是要升级的，不做下面的首次写盘；先看 [x86 安装与升级说明](https://openwrt.org/docs/guide-user/installation/openwrt_x86)。 旧镜像能下载，不代表还在维护。[OpenWrt 24.10 已停止安全更新](https://lists.openwrt.org/pipermail/openwrt-announce/2026-December/000091.html)；新装时选这个型号仍受维护的官方稳定版。
3. 先核对下载文件的 SHA-256，再写盘。Windows 在 PowerShell 用 `Get-FileHash -Algorithm SHA256 -LiteralPath "镜像文件的完整路径"`；macOS 用 `shasum -a 256 "镜像文件的完整路径"`；Linux 用 `sha256sum "镜像文件的完整路径"`。把引号里的文字换成实际下载的 `.img.gz` 路径，结果应与同版本、同文件的官方值完全一致。

<span id="制作启动盘"></span>
<span id="上传openwrt固件"></span>
<span id="刷入固件"></span>

## 写到备用盘，不碰原系统盘

用 [Etcher](https://github.com/balena-io/etcher/releases)打开校验通过的镜像。先拔掉无关的移动盘，目标选准备好的 U 盘，按型号和容量核对一次，再开始写入并等校验完成。写盘会清除目标盘上的所有分区和数据。看不清是哪块盘，或工具把目标标为系统盘时，停下核对，不启用强制写盘。Windows 写完如果提示格式化分区，点取消。

<span id="安装openwrt"></span>
<span id="连接小主机"></span>
<span id="启动小主机"></span>
<span id="重启"></span>

## 单独启动并验证网口

1. U 盘插到小主机。在开机启动菜单选这个盘，不改原系统盘。启动选项要和下载的镜像匹配；无法启动时，先核对 UEFI 与传统 BIOS 模式、镜像校验和设备启动要求。
2. **先不要接入家里现网。** 让测试电脑的网线直连小主机的 LAN 口，关闭电脑的 Wi-Fi，IP 设自动获取。新装官方 OpenWrt 通常用 `192.168.1.1`；确认电脑获得同网段地址，再打开 `http://192.168.1.1/`。找不到后台，先看本机显示器是否已启动，再按设备资料确认 LAN 口；不要猜 WAN/LAN 的网口编号。
3. 能打开后台、能设置独立管理员密码、重启一次后仍能登录，就完成了基础安装。若页面打不开但已启动，先检查 LAN 地址与 DHCP，再按该版本的官方说明核对 LuCI 是否包含在镜像中。

<span id="后话"></span>

## 接入现网，保留退路

接入前选 [主路由或旁路由](/blog/softrouter/)，分别配置地址、DHCP 和接线，不把仍使用默认地址和默认 DHCP 的设备直接插进家庭网络。想改用 SSD，可以在确认盘型、备份和恢复方式后，把同款镜像写到**另一块已确认可清空的 SSD**，再装回小主机从它启动；不覆盖唯一的原盘。只用 U 盘试跑时，关机拔掉它，再从原盘启动即可退回。
