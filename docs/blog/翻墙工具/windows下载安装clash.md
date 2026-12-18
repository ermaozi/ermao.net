---
title: Clash Verge Rev 下载与安装：Windows、macOS、Linux 选包和订阅导入
createTime: 2024/10/23 12:21:37
updateTime: '2026/12/18 08:14:10'
pageClass: reader-page
permalink: /article/0gematwc/
tags:
  - 科学上网
  - VPN
  - clash
  - windows
  - 翻墙
  - clash verge
description: Windows 选 x64 还是 arm64，Mac 和 Linux 下哪个包？从 Clash Verge Rev 安装、导入 Clash 订阅或 YAML 文件，到查看具体网站走的节点。
---

Windows 电脑下载 Clash Verge Rev，先打开「设置 → 系统 → 关于」。如果「系统类型」里写着 **基于 x64 的处理器**，下载文件名里带 `x64-setup.exe` 的那个就行。写着 ARM64，选 `arm64-setup.exe`。

已经装好了，打开「代理」一个节点也没有？直接跳到[导入订阅](#配置)。

<!-- more -->

<ToolGuideHeader tool="verge" />

## 1. 下载哪个安装包？ {#下载安装-直链与镜像}

打开上面的 GitHub 下载页，往下翻到 **Assets**。文件没列全就点「Show all assets」。文件名中间的版本号会变，认准后缀就行。

| 电脑 | 选这个文件 |
| --- | --- |
| Windows 10 / 11 | x64 选 `x64-setup.exe`，ARM64 选 `arm64-setup.exe` |
| [Mac 安装教程](/article/6vxkmmuh/) | M 系列选 `aarch64.dmg`，Intel 选 `x64.dmg` |
| Ubuntu、Debian、Deepin | 运行 `dpkg --print-architecture`，输出 `amd64` 选 `amd64.deb`，输出 `arm64` 选 `arm64.deb` |
| Fedora | 运行 `uname -m`，按结果选 `x86_64.rpm` 或 `aarch64.rpm` |

**怎么还有一个 `x64_fixed_webview2-setup.exe`？** 它把显示软件界面要用的 WebView2 也打包进去了。先下普通版就行。装完能看见托盘里的图标，打开面板却一片空白，再试这个带 WebView2 的包。

文件名最后还有个 `.sig` 的是签名文件，最底下两个 `Source code` 是源码，都不用装。

## 2. 安装 Clash Verge Rev {#快速安装要点}

**Windows** 双击下载好的 `.exe`，跟着安装向导走。平时用 WinGet 的同学也可以在终端里运行下面这行，两种方法挑一种就行。

```powershell
winget install --id ClashVergeRev.ClashVergeRev --exact --source winget
```

**Mac** 先确认是 macOS 12 或更高版本。打开 `.dmg`，把 Clash Verge 拖到「应用程序」，再从那里启动。碰到安全提示，先看[怎么核对安装包](/article/6vxkmmuh/#安装过程)。

**Linux** 在安装包所在的目录打开终端。下面以 [v2.6.0](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/v2.6.0) 的 x64 安装包为例。换了版本或架构，输入 `./Clash.Verge` 后按 Tab，让终端帮你补全文件名。

Ubuntu、Debian、Deepin 用这一行。

```bash
sudo apt install ./Clash.Verge_2.6.0_amd64.deb
```

Fedora 用这一行。

```bash
sudo dnf install ./Clash.Verge-2.6.0-1.x86_64.rpm
```

Arch 用户可参考[官方安装页](https://www.clashverge.dev/install.html)列出的 AUR 社区包。

## 3. 订阅那一栏，点「导入」还是「新建」？ {#配置}

打开左边的「订阅」。看下面这张图，右上角的「新建」是蓝的，「导入」却是灰的。手里有链接的话，先别急着点那个蓝按钮。

**机场给了订阅地址**

在机场后台点「复制 Clash 订阅」，回来点一下「订阅文件链接」那个框，按 `Ctrl + V` 粘贴。这时候旁边的「导入」就能点了。Mac 上用 `⌘ V`。

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/verge-import.png" width="2006" height="952" alt="Clash Verge 订阅页，链接输入框右边依次是「导入」和「新建」" loading="lazy" decoding="async">
<figcaption>有链接就粘在左边，点紧挨着输入框的「导入」。（<a href="https://www.clashverge.dev/guide/quickstart.html">官方快速入门，旧版 Mac 界面</a>）</figcaption>
</figure>

浏览器地址栏里那一串一般是机场的登录页。后台有好几个复制按钮的，先看[该复制哪条订阅](/article/jichang-subscription-guide/)。还没买套餐的同学，可以先[对比机场套餐与风险，并核对 Clash 订阅兼容性](/posts/vpn/#airport-comparison)。

**电脑里已经有个 YAML 文件**

把 `.yaml` 或 `.yml` 文件直接拖进「订阅」页就行。拖不进去，再点右边的「新建」，类型选「本地」，点「选择文件」，选好再保存。少了选文件这一步，点保存也会多一张卡片，只不过里面是空的。

举个例子，桌面上有个 `home.yaml`，导进去以后又在桌面上给它加了个节点，Clash 里怎么找也找不到。因为软件[把文件复制了一份](https://www.clashverge.dev/guide/profile.html)。**桌面上的文件改完了，得重新导入，再选中改过的那一份。**

### 换了节点，怎么还在走原来那条线？

回「订阅」点一下新加的卡片，再打开「代理」，右上角选「规则」。如果看见好几排带箭头的名字，先看每一排下面那行小字。

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/verge-groups.png" width="1862" height="1994" alt="代理组示例，YouTube 选中默认代理，默认代理又选中了故障转移" loading="lazy" decoding="async">
<figcaption>从下面的 YouTube 往上找，「默认代理」选的是「故障转移」。（<a href="https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.6.0/README.md">官方仓库的代理组示例</a>）</figcaption>
</figure>

就拿图里的 YouTube 来说，它选的是「默认代理」。再往上翻到第一行，「默认代理」选的又是「故障转移」。这时候你去「冷门自选」里换个节点，YouTube 压根儿没走那个组，当然没变化。

想单独给 YouTube 换条线，点开这一行右边的小箭头。能直接选节点，就选一个。要是里面只有几个组，就顺着选中的组找下去。每家机场起的名字都不一样，**看自己那一行选了谁**就行。

最后到「设置」打开「系统代理」。用完在这里关掉，订阅会留着。

## 4. 我刚打开的网站，走了哪个节点？ {#测试}

把「连接」页放在浏览器旁边。还拿刚才的 YouTube 举例，先搜 `youtube.com`，再切到浏览器刷新首页。先看「活跃」，找不到就翻翻「已关闭」。有些请求一眨眼就结束了。

看同一条记录里的「规则」和「链路」。**链路里有刚才选的节点名**，这条请求就走了它。要是首页能打开，视频却一直转圈，清掉刚才的搜索词，点播放，再搜 `googlevideo.com`。输送视频的请求和打开首页的请求，走的可能是两条线。

| 你看到的情况 | 接下来查哪里 |
| --- | --- |
| 链路是 `DIRECT` | 这次请求走了直连。看它命中了哪条[分流规则](/blog/clash-rules-config/)，在别的组里换节点没用。 |
| 链路是另一个节点 | 看这条连接用的是哪个代理组。比如视频站单独分到「流媒体」，就去这个组里选。换好后重新建立连接再看。 |
| 一条记录都没有 | 先确认系统代理还开着，再用浏览器新开一个隐私窗口访问同一网址，排除已缓存的页面。 |
| 节点测得出延迟，网页打不开 | 测延迟用的地址跟你访问的网站可能不同。换个地区的节点，再试同一页。 |

## 常见问题 {#常见问题-faq}

**「尚未激活订阅」和「未获取到代理信息」有什么区别？**

前者先回「订阅」选中配置。后者先看订阅里有没有可用的代理组和节点，尤其检查刚导入的本地文件。配置没问题，再重启内核看日志。

**导入时报错，重新装软件有用吗？**

先核对套餐是否到期、链接有没有复制完整、机场是否支持 Clash 或 Mihomo。遇到证书错误，先校准电脑时间，再联系订阅提供方核对域名和证书。不要勾选「允许无效证书」，也别把带令牌的订阅贴到评论里。

**浏览器能用，另一个程序不行，切全局有用吗？**

如果「连接」里始终没有这个程序的新请求，先看程序是否支持系统代理。确实不支持，再按[官方快速入门](https://www.clashverge.dev/guide/quickstart.html)检查服务和 TUN（虚拟网卡）设置。切「全局」只会改变已经进了 Clash 的请求往哪儿走。

**打开代理后，原来能上的网站也打不开了。**

先关掉刚才打开的系统代理或 TUN，确认原来的网络恢复。电脑同时开着其他代理软件的话，先停掉其中一个，再单独试。

## 官方操作说明 {#其他}

[最新正式版](https://github.com/clash-verge-rev/clash-verge-rev/releases/latest) · [官方界面图解](https://www.clashverge.dev/guide/quickstart.html) · [远程订阅与本地文件](https://www.clashverge.dev/guide/profile.html)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
