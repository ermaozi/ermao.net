---
title: Clash Verge Rev 下载与安装：Windows、macOS、Linux 选包和订阅导入
createTime: 2024/10/23 12:21:37
updateTime: '2026/12/16 09:51:23'
permalink: /article/0gematwc/
tags:
  - 科学上网
  - VPN
  - clash
  - windows
  - 翻墙
  - clash verge
description: 从官方 Releases 下载 Clash Verge Rev，按 Windows、macOS、Linux 和 x64/ARM64 选安装包，导入 Clash 订阅并验证连接。
---

第一次用 Clash Verge Rev，按这个顺序来：**下载对应系统的安装包 → 导入 Clash 订阅 → 开系统代理并验证网页**。客户端不自带节点，你需要一条支持 Clash 或 Mihomo 的订阅链接，或者已有的 Clash YAML 配置文件。

<!-- more -->

## 1. 下载：按系统和芯片选包 {#下载安装-直链与镜像}

打开 [Clash Verge Rev 最新正式版](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest)，展开 **Assets**。下载安装包，不选页面底部的 **Source code** 压缩包。

| 你的电脑 | 安装包怎么选 |
| --- | --- |
| Windows 10 / 11 | 打开「设置 → 系统 → 关于」，看「系统类型」。x64 处理器选 `x64-setup.exe`，ARM64 选 `arm64-setup.exe`。两者都是 64 位，但不能当成同一个包。 |
| macOS 12 或更新版本 | 苹果菜单 →「关于本机」。显示 Apple 芯片选 `aarch64.dmg`；显示 Intel 处理器选 `x64.dmg`。 |
| Debian / Ubuntu / Deepin | 运行 `dpkg --print-architecture`。`amd64` 对应 `amd64.deb`，`arm64` 对应 `arm64.deb`。 |
| Fedora 等使用 RPM 的系统 | 运行 `uname -m`。选择与输出对应的 `.rpm`，例如 `x86_64.rpm` 或 `aarch64.rpm`。 |

Windows 安装包带 `fixed_webview2` 的版本包含 WebView2。普通安装包能正常打开界面就不用下载它。Arch 系统可看[官方安装说明](https://www.clashverge.dev/install.html)的 AUR 路径；AUR 是社区打包渠道。

## 2. 安装并打开客户端 {#快速安装要点}

- **Windows**：双击下载的 `.exe`，按向导安装。已装 WinGet 的电脑也可运行 `winget install --id ClashVergeRev.ClashVergeRev --exact --source winget`。
- **macOS**：打开 `.dmg`，把 Clash Verge 拖到「应用程序」，再从那里打开。遇到系统拦截时先核对下载来源，不要关闭系统安全功能。
- **Linux**：在终端进入安装包所在目录，再运行与你发行版对应的命令。下面用 v2.6.0 的 x64 安装包举例。文件名以实际下载的为准，可以输入开头后按 Tab 补全；手动输入时，路径有空格要加引号。

```bash
# Debian / Ubuntu / Deepin，.deb 示例
sudo apt install "./Clash Verge_2.6.0_amd64.deb"

# Fedora，.rpm 示例
sudo dnf install "./Clash Verge-2.6.0-1.x86_64.rpm"
```

安装后从应用菜单打开 **Clash Verge**。

## 3. 导入订阅并选节点 {#配置}

1. 打开左侧「订阅」，把链接粘贴到顶部输入框，点「导入」。如果拿到的是本地 YAML，在订阅页点「新建」，类型选「本地」，选择文件后保存。
2. 看到新的配置卡后，点选它；打开「代理」，确认能看到节点列表。在要用的策略组里选一个节点，并把模式设为「规则」。
3. 只需要让浏览器使用代理时，先在「设置」打开「系统代理」，保持 TUN 关闭。macOS 若提示权限不足，按应用提示安装系统服务后再试。规则模式是否让某个网站走所选节点，取决于订阅本身的规则。

还没有订阅？可先[对比机场套餐与风险，并核对 Clash 订阅兼容性](/posts/vpn/#airport-comparison)。订阅链接通常带有账户令牌，不要贴到评论区、截图或在线转换网站。

## 4. 验证连接 {#测试}

重新打开原来访问失败的网页，再到客户端「连接」页按域名查看「链路」；活跃列表找不到时看一下「已关闭」。**页面能打开、链路显示经所选代理组或节点转发**，才说明这次请求确实走了代理。只看到节点延迟，不代表目标网站一定能用。

如果仅某个 app 不使用系统代理，再考虑 TUN。按[官方说明](https://www.clashverge.dev/guide/quickstart.html)和当前版本提示启用所需服务，单独验证那个 app。不必为了测试浏览器把两个开关都打开。

## 常见问题 {#常见问题-faq}

- **订阅导入失败**：核对是否复制了完整的 Clash/Mihomo 订阅链接，再检查套餐状态。证书报错时先确认系统时间并询问订阅提供方，不要跳过证书校验。
- **网页能用，另一个程序不行**：先确认那个程序是否使用系统代理，别先重装。需要时才测试 TUN。
- **打开后连原本正常的网站也打不开**：先关闭刚打开的系统代理或 TUN，重试原网站，再按影响范围查规则、节点或与其他代理软件的冲突。

## 官方操作说明 {#其他}

[下载与安装](https://www.clashverge.dev/install.html) · [订阅导入](https://www.clashverge.dev/guide/profile.html) · [快速入门及界面示例](https://www.clashverge.dev/guide/quickstart.html)
