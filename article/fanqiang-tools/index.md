---
url: /article/fanqiang-tools/index.md
description: >-
  按 Windows、macOS、安卓、iPhone 和 Linux 选翻墙工具。整理 Clash Verge Rev、小火箭、Clash Mi、v2rayN
  等 11 款客户端的图标、版本、更新日期、官方下载地址和订阅导入步骤。
---
之前写了好几篇 Clash 的教程，电脑上点「订阅」，安卓手机上叫「配置」，换到 iPhone 上又成了「我的配置」。名字里都带个 Clash，连粘贴地址的地方都不一样。

索性把下载地址和教程放在一起。选一下你的设备，装好以后点「使用方法」。

## 按设备选工具 {#电脑和手机分别装什么}

点版本号可以看更新说明。这里列的是 GitHub 正式版，App Store 链接指向美区。同一个版本在两边上架的日子有时会差几天。

## 下载页那么多文件，点哪个？ {#官方下载}

在 GitHub 上往下翻到 `Assets`。最下面那两个 `Source code` 是源码，咱们要找的安装包在上面。

* **Windows**　先打开「设置 → 系统 → 关于」，看「系统类型」。写着 x64 就选 `x64`、`x86_64` 或 `win64`，ARM 电脑选 `arm64`。v2rayN 下载的是压缩包，先整个解压再运行。
* **Mac**　点左上角的苹果图标，打开「关于本机」。M 系列芯片选 `arm64` 或 `aarch64`，Intel 选 `x64` 或 `x86_64`。安装过程看[这篇 Mac 安装教程](/article/6vxkmmuh/)。
* **安卓**　找后缀是 `.apk` 的文件。现在的手机大多能装 `arm64-v8a`，拿不准就看有没有 `universal` 通用包。[sing-box](/blog/sing-box-android/) 认准 `SFA-` 开头的 APK，带 `linux` 或 `openwrt` 的同名后缀包用在别的系统上。
* **Linux**　Ubuntu、Debian 一般下 `.deb`，Fedora 下 `.rpm`。[Clash Verge Rev 安装包对照表](/article/0gematwc/#下载安装-直链与镜像)里按系统和架构分好了。

## 电脑和手机能用同一条订阅吗？ {#从安装到连通}

我在 Windows 上用 **Clash Verge Rev**，安卓手机上用 **Clash Meta for Android**，iPhone 上用 **Clash Mi**。机场给的 Clash 订阅，三个软件都能读的话，复制同一条就行。能不能同时开着，还得看套餐限制几台设备、几个在线 IP。

拿到的是 `.yaml` 文件也不用想办法把它变成网址。在 Clash Verge Rev 的「订阅」里点「新建」，类型选[本地](/article/0gematwc/#配置)，直接导入文件就行。

**装完一个节点都没有很正常。** 软件装好了，还得有[订阅或者节点](/article/jichang-subscription-guide/)。如果机场后台只给了自家 App 的下载地址和登录账号，先问问客服支不支持第三方客户端。

机场给的是 V2Ray 订阅，电脑上用 [v2rayN](/blog/v2rayn/)，安卓手机上用 [v2rayNG](/blog/v2rayng/)。点开这两个下载页，作者都叫 2dust。手机上下名字后面多了个 **G** 的那个。

### 小火箭在哪儿填订阅？ {#\_4-shadowrocket-iphone-上经典的小火箭}

点右上角的 `+` 以后，先点一下「类型」，换成 `Subscribe`。再看下面就有 URL 了。[小火箭这篇教程](/article/z747kgjd/#shadowrocket-官方界面)里有截图。用 Clash Mi 的同学，在「我的配置」里点 `+`，选[添加配置链接](/blog/clashmi/#第-1-步-把订阅链接导进去)。

## 有延迟，网页还是打不开 {#连不上先查哪里}

有时候明明换了一家机场，打开「代理」一看，怎么还是原来那几个节点？回到「订阅」里点一下刚导入的配置。**保存了新配置，还得选中它。**

节点没选错的话，我一般把 Clash Verge Rev 的[「连接」页面](/article/0gematwc/#测试)放在旁边，浏览器刷新一下刚才打不开的网页，搜一下这个域名。动作慢了就翻一下「已关闭」，刚才那条记录可能已经跑到那边去了。

| 「连接」里看到什么 | 接下来怎么查 |
| --- | --- |
| 找不到这个域名 | 先看系统代理开没开。浏览器能用，单独某个软件没记录，再看看它支不支持系统代理，或者读一下 [TUN 说明](https://www.clashverge.dev/guide/quickstart.html)。 |
| 链路写着 `DIRECT` | 这次请求走了直连。想让它走代理，先看命中了哪条[分流规则](/blog/clash-rules-config/)。 |
| 链路里已经有节点名 | 换个地区的节点，再刷新同一个网址。测速有几十毫秒，只能说明测速地址能通。 |

发截图问问题之前，记得把订阅链接和二维码遮住。别人拿到它，也能用你的流量。

[电脑翻墙教程](/blog/how-to-vpn-on-computer/) · [手机翻墙教程](/blog/how-to-vpn-on-mobile/) · [机场推荐](/posts/vpn/) · [软路由教程](/blog/softrouter/)
