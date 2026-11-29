---
title: Asspp下载使用教程：iPhone多账号切换App Store、跨区下载应用神器
createTime: 2026/02/24 07:29:07
permalink: /blog/asspp-download-guide/
tags:
  - Apple ID
  - App Store
  - 跨区下载
  - iOS工具
  - TrollStore
  - 科学上网
  - Asspp
description: Asspp 下载安装教程：介绍 iPhone 和 Mac 上的多 Apple ID 管理、跨区 App Store 浏览与 IPA 下载，以及项目归档后安装前要确认的事项。
---

很多果粉都有这样的烦恼：想下载美区的 ChatGPT、日区的游戏，或者某个 App 更新后变难用了想退回旧版——但每次都要退出 Apple ID、重新登录、换区，操作繁琐又容易出问题。

**Asspp** 就是为了解决这个痛点而生的工具。简单来说，它能让你**同时管理多个 Apple ID**，在不同国家的 App Store 之间**一键切换**，下载任何区域的应用，而且**完全不用退出你手机上的系统账号**。

> 💡 **使用 Asspp 下载外区应用时，你可能需要科学上网环境才能正常连接 Apple 服务器。** 如果你还没有稳定的翻墙工具，可以先看看这篇 👉 [2026年好用的翻墙机场推荐](/posts/vpn/)，找一个适合自己的线路。

<!-- more -->

**安装前先看：** [Asspp 官方仓库](https://github.com/Lakr233/Asspp)已于 2026 年 11 月 18 日归档。已有版本仍可在 Releases 查看，但重新签名不会修复登录或下载失效。如果只是想换区，可以先看 [Apple 官方的换区条件](https://support.apple.com/zh-cn/118283)。

## Asspp 能做什么？

![Asspp界面预览 =3317x1660](https://image.ermao.net/images/blog/asspp-download-guide/20260224_073116-3c6273.png)

在开始安装之前，先了解一下 Asspp 到底有哪些实用功能：

| 功能 | 说明 | 适合谁 |
|------|------|--------|
| 🌍 **一键切换 App Store 区域** | 美区、日区、港区、国区……随意浏览，不用换区 | 想下载外区独占 App 的用户 |
| 👥 **多 Apple ID 管理** | 添加多个账号，自动匹配对应区域下载 | 有多个 Apple ID 的用户 |
| 📦 **下载 IPA 安装包** | 从苹果服务器直接下载正版 IPA 文件 | 需要备份 App 或用巨魔安装的用户 |
| ⏪ **下载 App 旧版本** | 查看并下载某个 App 的历史版本 | App 更新后变卡/变难用，想退回旧版 |
| 📱 **支持 iOS + macOS** | 两个平台都能用，体验流畅 | 苹果全家桶用户 |

## Asspp 安装教程

### 方法一：iOS 手动安装（推荐新手）

这是最简单直接的方式，不需要折腾 GitHub：

1. **下载 IPA 文件**：打开 [Asspp Releases 页面](https://github.com/Lakr233/Asspp/releases)，找到最新版本，下载 `.ipa` 文件
2. **选择签名工具安装**：
   - **TrollStore（巨魔）用户**：直接用巨魔安装，最省心
   - **AltStore 用户**：通过 AltStore 侧载安装
   - **SideStore 用户**：WiFi 无线安装，不需要连电脑
3. **打开 Asspp**，登录你的 Apple ID 即可开始使用

> 如果你不知道什么是巨魔/AltStore，简单理解就是：它们是 iPhone 上安装第三方 App 的工具，类似安卓的 APK 安装。

### 方法二：iOS 自动构建（适合有开发者账号的用户）

如果你有 Apple 开发者证书，可以通过 GitHub Actions 实现自动构建和推送更新：

1. 在 GitHub 上 **Fork** [Asspp 仓库](https://github.com/Lakr233/Asspp)
2. 配置 GitHub Actions，填入你的开发者证书信息
3. 构建完成后会生成一个 **OTA 安装链接**，以后直接在手机浏览器打开就能安装/更新


::: collapse

- 详细配置指南（点击展开）

    [详细配置指南英文原文](https://github.com/Lakr233/Asspp/blob/main/Resources/Document/FORK_AUTOBUILD_GUIDE.md)

    ## GitHub Actions 自动构建与签名指南

    本指南介绍如何设置你自己 Fork 的 Asspp 仓库，通过 GitHub Actions 自动构建、签名并发布应用。

    这样做的好处：

    1.  **重建已有版本**：工作流可以用现有源码重新构建和签名，不会为已归档的上游带来新版本。
    2.  **OTA 安装**：通过网页链接直接在 iPhone 上安装应用，无需电脑。
    3.  **自动签名**：使用你自己的 Apple 开发者证书完成签名。

    ---

    ## 1. 前置条件

    - **Apple 开发者账号**：需要付费账号才能创建所需的证书和描述文件。
    - **签名资源**：
    - **分发证书**：从钥匙串访问（Keychain Access）导出的 `.p12` 文件（需设置密码）。
    - **描述文件**：包含你设备 UDID 的 Ad Hoc `.mobileprovision` 文件。
    - **GitHub 账号**：用于 Fork 仓库和运行 Actions。

    ## 2. Fork 并配置仓库

    1.  将 [Asspp 仓库](https://github.com/Lakr233/Asspp) **Fork** 到你的账号下。
    2.  进入 **Settings** -> **Actions** -> **General**。
        - 在 "Workflow permissions" 下，选择 **Read and write permissions**（读写权限）。
        - 点击 **Save** 保存。
    3.  进入 **Settings** -> **Pages**。
        - 在 "Build and deployment" 下，将 **Source** 设为 **GitHub Actions**。

    ## 3. 配置 Secrets 和 Variables

    你需要将签名密钥提供给 GitHub，这样它才能帮你签名应用。

    ### 方式 A：自动配置（推荐）

    我们提供了一个脚本来自动生成所需的值。

    1.  打开终端，进入项目目录。
    2.  运行辅助脚本：

        ```bash
        ./Resources/Scripts/generate.github.action.inputs.sh \
        --p12 /path/to/your/certificate.p12 \
        --p12-password 'your-p12-password' \
        --mobileprovision /path/to/your/profile.mobileprovision
        ```

    3.  脚本会输出一组 Secrets 和 Variables 的值。你可以：
        - 手动复制粘贴到 GitHub Settings 中。
        - 或者使用生成的 `apply-with-gh.sh` 脚本（需要安装 `gh` CLI 工具）自动应用。

    ### 方式 B：手动配置

    进入 **Settings** -> **Secrets and variables** -> **Actions**。

    #### Secrets（新建仓库密钥）

    | 名称                              | 值                | 说明                                               |
    | :-------------------------------- | :---------------- | :------------------------------------------------- |
    | `IOS_CERT_P12_BASE64`             | `[Base64 字符串]` | 你的 `.p12` 证书文件转换为 Base64 后的内容。       |
    | `IOS_CERT_PASSWORD`               | `[字符串]`        | 你的 `.p12` 文件的密码。                           |
    | `IOS_PROVISIONING_PROFILE_BASE64` | `[Base64 字符串]` | 你的 `.mobileprovision` 描述文件转换为 Base64 后的内容。 |

    _在 macOS 上获取 Base64：_ `base64 -i certificate.p12 | pbcopy`

    #### Variables（新建仓库变量）

    | 名称                | 值               | 说明                                                                                                     |
    | :------------------ | :--------------- | :------------------------------------------------------------------------------------------------------- |
    | `IOS_BUNDLE_ID`     | `wiki.qaq.Asspp` | **重要**：必须与你的描述文件（Provisioning Profile）中的 App ID 一致。                                   |
    | `IOS_EXPORT_METHOD` | `ad-hoc`         | 通常填 `ad-hoc`。                                                                                        |
    | `IOS_OTA_BASE_URL`  | _（可选）_       | 如果你为 GitHub Pages 使用了自定义域名，在此填入（如 `https://apps.example.com`）。否则留空。             |

    ## 4. 触发构建

    1.  进入你 Fork 仓库的 **Actions** 标签页。
    2.  在左侧选择 **Upstream Signed iOS Build** 工作流。
    3.  点击 **Run workflow**。
        - 输入项保持默认即可。
    4.  等待构建完成（通常需要 5-10 分钟）。

    ## 5. 安装应用

    构建完成后：

    1.  进入你仓库的 **Releases** 页面，应该能看到一个新的发布版本。
    2.  在 iPhone 上用 **Safari** 打开 **安装页面**：
        - 链接格式：`https://<你的用户名>.github.io/<仓库名>/ios/latest/install.html`
    3.  点击 **Install（安装）**。

    ## 常见问题排查

    - **提示"无法验证 App"**：前往 iOS 设置 -> 通用 -> VPN 与设备管理，信任你的证书。
    - **安装一直等待中**：确认你的设备 UDID 已包含在上传的描述文件中。
    - **构建失败**：查看 Actions 日志。常见错误包括 Bundle ID 不匹配或证书过期。

:::

### 方法三：macOS 安装

先确认下载来源和文件完整性，再根据实际告警处理：

1. 仅从项目官方 [Releases 页面](https://github.com/Lakr233/Asspp/releases) 获取对应版本的 `.zip`，核对发布信息及提供的签名或校验值；无法确认来源或完整性时停止安装并联系开发者
2. 解压后，将 `Asspp.app` 拖到「**应用程序**」文件夹
3. **首次打开**时，按实际提示区分处理，不要统一当作普通确认框：

**“开发者无法验证”或“Apple 无法检查是否包含恶意软件”：** 这不代表软件已被证明安全。只有确认来源可信且文件未被篡改后，才可参考 [Apple 官方指引](https://support.apple.com/en-us/102445)，在「系统设置 → 隐私与安全」中查看是否提供「仍要打开」；有疑虑就停止。

**“将损坏你的电脑”、恶意软件或“已损坏”：** 停止安装，不要绕过告警。联系开发者核查，按系统提示处理文件。

> 非 App Store 应用并不都会触发相同告警；签名、公证、文件状态和系统设置会影响检查结果。本文不保证任何下载包安全。

## 系统要求

- **iPhone/iPad**：需要 iOS 17.0 或更高版本
- **Mac**：需要 macOS 15.0 或更高版本
- **Apple ID**：至少需要一个 Apple ID 来登录（建议用备用号，原因见下文）

## 使用 Asspp 的注意事项

::: warning 重要安全提醒
**请一定使用备用 Apple ID 登录 Asspp，不要使用你的主力账号！**

Asspp 使用的底层通信方式（与 ipatool 类似）并非苹果公开支持的官方接口。[项目安全提醒](https://github.com/Lakr233/Asspp#-special-notice)警告：账号被封可能导致设备出现无法解除的激活锁；官方所称“暂无已确认案例”针对的是这一激活锁后果，不代表没有账号被封或今后不会发生。请仅使用自己管理的备用账号。

另外，**你的设备 GUID 类似于密码，千万不要泄露给别人**。
:::

::: info 关于协议稳定性
Asspp 底层使用的通信协议曾经历过几次失效，可能的原因包括：
- 太多人滥用，触发苹果风控
- 苹果修改了接口或协议
- 苹果加强了网关安全策略

如果将来通信方式再次失效，项目不保证能够恢复。只备份自己有权保留的应用文件，不要把重要账号与长期使用需求依赖于该工具。
:::

## 需要其他地区的 Apple ID？

Asspp 下载对应商店的应用需要相应地区的 Apple ID，请使用自己管理的备用账号。[共享 Apple ID 页面](../翻墙工具/免费AppleID账号.md)介绍的是临时共享账号及其登录、隐私和更新限制，不是账号注册教程；共享账号不等于自己可控制的备用账号。

## 搭配科学上网效果更佳

Asspp 连接 Apple 服务器下载外区应用时，有时需要对应地区的网络环境。搭配一个稳定的翻墙工具，可以让下载更顺畅、连接更稳定。

如果你还没有合适的科学上网工具，推荐阅读：

- 👉 [2026年便宜好用的翻墙机场推荐](/posts/vpn/) — 精选高性价比机场，低至2元/月
- 👉 [iPhone 翻墙教程（Shadowrocket）](../翻墙工具/Shadowrocket新手使用教程.md) — 小火箭配合 Asspp 使用效果最佳
- 👉 [电脑翻墙教程](../翻墙工具/电脑如何翻墙.md) — Mac 上使用 Asspp 时的翻墙方案

## 常见问题

### Asspp 登录时报错怎么办？

检查你的网络环境，确保能正常连接 Apple 服务器。如果在国内直连不行，请开启 [科学上网工具](/posts/vpn/) 后再试。

### Asspp 和直接换区有什么区别？

更改现有 Apple 账户的国家或地区不等于退出 iCloud。[Apple 官方流程](https://support.apple.com/zh-cn/118283)是在“设置”中点按姓名，进入“媒体与购买项目”更改“国家/地区”；需要先处理账户余额、阻止换区的订阅等事项，部分内容在新地区可能不可用。

Asspp 在应用内管理多个账户并浏览不同商店地区，无需替换设备的主 iCloud 账户，但它会处理你输入的账户凭据，不能保证对设置和数据零影响。仅使用自己管理的备用账户，并先阅读[项目安全提醒](https://github.com/Lakr233/Asspp)。

### 下载的 IPA 文件有什么用？

IPA 是 iOS 应用的安装包。你可以用它来：备份喜欢的 App、通过巨魔安装到其他设备、保存旧版本以备不时之需。

### 免费吗？

Asspp 是开源免费的工具，代码托管在 [GitHub](https://github.com/Lakr233/Asspp) 上，任何人都可以查看源码。

---

::: tip 免责声明
本文仅供学习和研究参考，Asspp 是第三方开源项目，与 Apple Inc. 无关。使用本软件产生的任何后果由用户自行承担。请遵守当地法律法规。
:::
