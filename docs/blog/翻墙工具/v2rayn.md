---
title: v2rayN 使用教程，订阅加好了，怎么一个节点都没有？

createTime: 2026/12/17 21:08:51
updateTime: 2026/12/18 08:26:08
pageClass: reader-page
permalink: /blog/v2rayn/
tags:
  - v2rayN
  - Windows
  - V2Ray
  - 翻墙工具
  - 机场订阅
description: v2rayN 的 Windows 版选哪个压缩包，订阅地址填在哪儿？从添加分组到更新节点、设置活动配置，再到用完恢复系统代理，附 macOS 和 Linux 选包方法。
---

有的同学装好了 v2rayN，把机场给的订阅地址填进去，点了「确定」。回到主界面一看，多了个机场的名字，下面一个节点都没有。

还差一下。点刚加的那个分组，再点上面的 **「订阅分组 → 更新当前订阅 (不通过代理)」**。等节点出来了，直接跳到[选节点](#connect)这一步。

<!-- more -->

<ToolGuideHeader tool="v2rayn" />

## Windows 电脑下载哪个压缩包？

打开上面的 GitHub 下载页，往下翻到 `Assets`。Windows 10、11 在「设置 → 系统 → 关于」里看一眼**系统类型**。

**基于 x64 的处理器**，下 `v2rayN-windows-64.zip`。同一页还有个带 `desktop` 的，Intel 和 AMD 的 64 位电脑也能用，两个版本的界面有点区别。

<figure class="guide-shot release">
<img src="/img/fanqiang-tools/guides/v2rayn-assets.jpg" width="653" height="324" alt="v2rayN 的 Windows x64 下载列表，第一项带 desktop，第三项是常规压缩包" loading="lazy" decoding="async">
<figcaption><a href="https://github.com/2dust/v2rayN/releases/tag/7.25.6">7.25.6 下载页</a>。这篇教程用图里第三个压缩包。带 .sig 的是签名。</figcaption>
</figure>

如果写的是「基于 ARM 的处理器」，64 位系统选 `v2rayN-windows-arm64.zip`。老电脑如果装的是 32 位 Windows，找 `v2rayN-windows-86.zip`。能不能运行还得看[系统版本要求](https://github.com/2dust/v2rayN/wiki/Release-files-introduction)。

右键点「全部解压」。解压完打开文件夹，怎么里面还有个同名的 `v2rayN-windows-64`？再点进去一层，就能看到 `bin` 文件夹，旁边还有 `AmazTool.exe` 和 **`v2rayN.exe`**。双击后面这个。

想放到桌面上，右键给它建个快捷方式。单独把 `v2rayN.exe` 拖出去，软件就找不到旁边那些文件了。

用 Mac 的同学，M 系列芯片选 `macos-arm64.dmg`，Intel 选 `macos-64.dmg`。Ubuntu、Debian 找 `.deb`，Fedora 找 `.rpm`，再核对处理器架构。安卓手机用的是名字后面多了个 G 的 [v2rayNG](/blog/v2rayng/)。

## 机场给的是订阅地址，填在哪儿？ {#subscription}

先到机场后台点「复制 V2Ray 订阅」或「复制 v2rayN 订阅」。别把浏览器地址栏里的登录网址复制过来了。

比如你买了一份月付套餐，另外还有个平时舍不得用的不限时流量包。两家机场的节点都叫「香港 01」，全放一块儿，过两天你就分不清了。给它们各建一个分组。

1. 点顶部「订阅分组 → 订阅分组设置 → 添加」。
2. 「别名」就填「包月」。下面那个 **「可选地址 (Url)」**，把订阅链接粘进去。只想把几个手动加的节点放进这一组，才可以留空。
3. 勾上「启用更新」，点「确定」，关掉分组设置窗口。
4. 回主界面选「包月」，点「订阅分组 → 更新当前订阅 (不通过代理)」。

第二家照着加一遍，名字换成「备用」。以后哪一家加了新节点，就点哪一组，重复第 4 步。重置过订阅地址的，先在「订阅分组设置」里编辑原来的分组，换掉旧地址。

**点了更新，怎么出来一排 Xray、mihomo、sing_box？**

<figure class="guide-shot">
<img src="/img/fanqiang-tools/guides/v2rayn-check-update.png" width="1228" height="571" alt="v2rayN 检查更新窗口，列表中是内核和 GeoFiles，底部有通过代理更新选项" loading="lazy" decoding="async">
<figcaption>这里的 Update via proxy 管的是软件更新。要找节点，关掉这个窗口，回到「订阅分组」。<a href="https://github.com/2dust/v2rayN/pull/10090">图来自 v2rayN 项目的英文界面演示</a></figcaption>
</figure>

### 只有一条节点链接，或者一张二维码呢？ {#single}

开头是 `vless://`、`vmess://`、`trojan://` 的，复制完整的一行，回到 v2rayN 点一下节点列表，再按 **Ctrl + V**。也可以点「配置项 → 从剪贴板导入分享链接」。

为什么要先点一下列表？如果光标还在搜索框里，按 Ctrl + V 就把节点粘到搜索框里去了。[这个快捷键](https://github.com/2dust/v2rayN/wiki/Description-of-some-ui)在输入框外面才管用。

二维码就在电脑屏幕上，点「配置项 → 扫描屏幕上的二维码」。已经存成了图片，就选「扫描图片中的二维码」。单独加的节点不会跟着机场的订阅更新，二维码也别发给别人。

手里只有 Clash 的 YAML 文件，可以直接用 [Clash Verge Rev 导入本地配置](/article/0gematwc/#配置)。

## 列表有节点了，浏览器怎么用？ {#connect}

在「包月」里右键一个节点，点 **「设为活动」**。看一眼窗口底部的节点名。以后你切到「备用」看看还剩哪些节点，记得再看一眼底下的活动配置。只把列表里某一行点蓝，还没把这条设为活动。

第一次用，在窗口底部点 **「系统代理 → 自动配置系统代理」**。先不用开 TUN，拿 Edge 或 Chrome 新开一个标签页，试试刚才打不开的网址。

想比较两个节点，按住 Ctrl 选中这两行，右键选「测试真连接延迟 (多选)」。测出来几十毫秒，只能说明测试地址能通。换一个「设为活动」，再试同一个网页才知道。

要是 Edge 能打开，Chrome 却打不开，先看看 Chrome 有没有装单独管理代理的扩展。两个浏览器用的还真不一定是同一个代理。

## 退出以后，电脑连普通网页也打不开了 {#off}

先别忙着重装。打开 v2rayN，看看底下选的是「清除系统代理」还是「不改变系统代理」。

拿平时没设过代理的家用电脑举例。你让 Windows 把浏览器的请求送到本机的代理端口，软件退出了，这个端口就没人接了。要是临走前还特意点了一下「不改变系统代理」，Windows 就把刚才那个设置保留了下来。

重新打开 v2rayN，选 **「系统代理 → 清除系统代理」**，再从任务栏右下角的托盘退出。先试试平时不用代理能打开的网页。公司电脑原来有代理的，按原设置恢复。

## 更新不到节点，先看提示 {#troubleshooting}

- **未启用更新，跳过此订阅**。回到分组设置，编辑这一组，勾上「启用更新」。
- **无效的订阅内容**。到机场后台重新复制 [V2Ray 订阅](/article/jichang-subscription-guide/)，看一下套餐是否过期。别把带令牌的链接发到评论区。
- **下载订阅超时**。先试试能不能打开机场后台。如果已经有一条能用的线路，可以选「更新当前订阅 (通过代理)」再试。第一次装好，列表还空着，先用「不通过代理」。

[v2rayN 常见问题](https://github.com/2dust/v2rayN/wiki/Faq) · [电脑上还可以用哪些客户端？](/blog/how-to-vpn-on-computer/)

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
