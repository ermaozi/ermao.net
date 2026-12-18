---
title: Clash for Android 下载与安装：Clash Meta 安卓订阅教程（2026）
createTime: 2024/09/17 17:26:51
updateTime: '2026/12/17 21:13:35'
pageClass: reader-page
permalink: /article/eh8f4n86/
tags:
  - 科学上网
  - VPN
  - clash
  - android
  - 翻墙
  - Clash Meta
description: 安卓手机安装 Clash Meta for Android，图解 APK 选包、机场订阅导入、本地 YAML 导入、启动 VPN 和切换节点。找不到「代理」或仍显示旧节点时怎么查。
---

刚装好 Clash Meta，首页只有「配置」，找不到「代理」？**先导入订阅，选中配置，回首页点一下「已停止」。** 等它变成「运行中」，下面才会多出「代理」这一项。

<!-- more -->

<ToolGuideHeader tool="meta" />

## 下载安装

搜「Clash for Android」会找到好几个版本。这篇用的是 **MetaCubeX 维护的 Clash Meta for Android**，简称 CMFA。打开上面的 GitHub 下载页，看「Assets」里以 `cmfa-` 开头、以 `.apk` 结尾的文件。

| 你的情况 | 文件名里找这个词 |
| --- | --- |
| 不知道手机是什么架构 | `universal`，通用包大一点，省得猜 |
| 手机支持 64 位 ARM | `arm64-v8a` |
| 老设备只支持 32 位 ARM | `armeabi-v7a` |
| 安卓模拟器 | 先看模拟器的架构，再选匹配的包，例如 `x86_64` |

下载后点开 APK 安装。如果系统问是否允许这个来源安装应用，先核对下载页确实是 [MetaCubeX 的发布页](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/latest)。只给这次用来打开 APK 的浏览器或文件管理器临时授权，装好后关掉[这项权限](https://developer.android.com/distribute/marketing-tools/alternative-distribution?hl=zh-cn)。

如果提示签名冲突，别急着卸载旧版。先备份订阅和自己改过的规则，核对新旧安装包来源。换成通用包只能解决部分架构问题，解决不了签名冲突。

## 配置

先到机场后台点「复制 Clash 订阅」。只有机场的账号、密码还不够，软件本身不提供节点。没找到这个按钮的话，先看[订阅地址在哪儿](/article/jichang-subscription-guide/)，或者[对比机场套餐与风险，并核对 Clash Meta 订阅兼容性](/posts/vpn/#airport-comparison)。

下面用以前截的图认位置。新版界面多了几项，跟着「配置」「URL」和「保存」这几个按钮走就行。

### 1. 点「配置」，再点右上角的加号

<div class="cmfa-shots">

![首页的配置一栏显示未选择，点这一栏 =596x839](https://image.ermao.net/images/article/eh8f4n86/image.png)

![在配置列表右上角点加号 =595x358](https://image.ermao.net/images/article/eh8f4n86/image-1.png)

</div>

### 2. 选「URL」，粘贴订阅地址

「名称」可以直接填机场名。手里有两条订阅的话，起两个不同的名字，等会儿才好分辨。点「URL」这一行，把刚才复制的完整链接粘进去，点「确认」。普通 Clash 订阅把「Age 私钥」留空就行。

<div class="cmfa-shots">

![配置详情里的 URL 输入项 =597x711](https://image.ermao.net/images/article/eh8f4n86/image-2.png)

![把整条订阅粘贴到配置 URL，点确认 =594x897](https://image.ermao.net/images/article/eh8f4n86/image-3.png)

</div>

### 3. 保存后，记得点选这条配置

「自动更新」管的是隔多久去机场拉一次新配置。图里填的 `60` 是 60 分钟，第一次可以先不改。自己填非零周期时，最短是 15 分钟。首次导入时如果本地周期为 0，客户端也可能采用[订阅返回的更新周期](https://github.com/MetaCubeX/ClashMetaForAndroid/blob/v2.11.38/service/src/main/java/com/github/kr328/clash/service/ProfileProcessor.kt#L59-L61)。

**点右上角的小软盘保存。** 等它下载完回到列表，点一下新配置左边的圆圈。回首页，看看「配置」下面是不是你刚起的名字，旁边写着「已激活」。

<div class="cmfa-shots">

![自动更新以分钟为单位，图中举例填了 60 =596x828](https://image.ermao.net/images/article/eh8f4n86/image-4.png)

![保存后在配置列表点选新配置左边的圆圈 =599x258](https://image.ermao.net/images/article/eh8f4n86/image-6.png)

</div>

下次想手动更新节点，打开「配置」，点这条订阅旁边的菜单，选「更新」。更新软件本身仍然要到发布页下载 APK。

### 手里是 YAML 文件，怎么导入？

用电脑上现成的 Clash 配置，走这条路就行。

1. 把完整的 `.yaml` 文件传到自己的手机。回到「配置」点右上角的「＋」，这次选「文件」。
2. 填好名称，点「浏览文件」。新配置里会有一个空的 `config.yaml`，点它旁边的菜单，选「导入」，再选手机里那份文件。
3. 返回配置详情，点右上角保存。回到列表选中它。

本地文件不会跟着机场的订阅地址更新。电脑上导出的是一份依赖其他本地文件的配置时，单拷这一份可能缺规则或节点。机场提供 Clash 订阅链接的话，直接用链接省事些。

## 开始使用

回首页点最上面的「已停止」，第一次启动时按提示允许 Clash Meta 建立 VPN 连接。等上面显示「运行中」，再点下面新出现的「代理」。

<div class="cmfa-shots">

![已激活配置后，点首页上方的已停止卡片启动 =598x439](https://image.ermao.net/images/article/eh8f4n86/image-7.png)

![状态变成运行中后，下面出现代理入口 =593x592](https://image.ermao.net/images/article/eh8f4n86/image-8.png)

</div>

在「代理」里先用「规则模式」，找到可以手动选择的代理组，点一个节点。**现在切回浏览器，重新打开刚才访问不了的网页。** 如果买机场就是为了用某个 App，再打开那个 App 试一次。首页的「运行中」只能说明服务启动了。

用完想关掉，回首页再点一次「运行中」。下次点「已停止」就能启动，订阅不用重新导入。

## 连接失败先检查什么

| 遇到的情况 | 先试这一步 |
| --- | --- |
| 提示「没有选择配置文件」 | 看「配置」下面有没有显示「已激活」。如果列表里已经有名字，点一下它左边的圆圈。 |
| 导入时报错 | 检查复制的是 Clash 订阅还是机场登录页，再核对链接是否完整、套餐是否过期。 |
| 换了机场，看到的还是旧节点 | 看首页激活的配置名。选对了就手动更新这一条，留意有没有更新失败的提示。 |
| 允许 VPN 后又停了 | 看看有没有别的 VPN 或用本地 VPN 过滤广告的软件正在运行。个人手机可以先停掉另一个再试。 |
| 浏览器能用，某个 App 不行 | 先查「设置 → 网络」里的「访问控制模式」和「访问控制应用包列表」，看看这个 App 是否被排除。 |
| 都打不开 | 换另一个节点试同一个网页。再固定节点，分别用 Wi-Fi 和移动数据试一次。 |

## 延伸阅读

[电脑上用同一条订阅](/article/0gematwc/#配置) · [iPhone 上用 Clash Mi](/blog/clashmi/) · [手机教程](/blog/how-to-vpn-on-mobile/) · [电脑教程](/blog/how-to-vpn-on-computer/) · [安卓 GKD 教程](/blog/gkd-guide/)

## 其他

还有问题可以留言，或者发邮件给我 [admin@ermao.net](mailto:admin@ermao.net)。告诉我手机型号、安卓版本、卡在哪一步和具体报错就行。**订阅地址、节点二维码、私钥记得整块遮住**，别直接把配置文件发过来。

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>

<style>
.reader-page .vp-doc .cmfa-shots {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: 12px;
  max-width: 632px;
  margin: 18px auto;
}
.reader-page .vp-doc .cmfa-shots > p {
  margin: 0;
}
.reader-page .vp-doc > div:first-child .cmfa-shots p > img[width][height] {
  width: 100%;
  height: auto;
  margin: 0;
}
@media (max-width: 560px) {
  .reader-page .vp-doc .cmfa-shots {
    grid-template-columns: minmax(0, 1fr);
    max-width: 340px;
  }
}
</style>
