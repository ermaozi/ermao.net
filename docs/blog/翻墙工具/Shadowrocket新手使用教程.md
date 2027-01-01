---
title: Shadowrocket（小火箭）下载安装与节点订阅教程（2026）
createTime: 2025/01/03 18:18:11
updateTime: 2026/12/24 13:47:45
pageClass: reader-page
permalink: /article/z747kgjd/
tags:
  - Shadowrocket
  - 小火箭
  - 科学上网
  - iOS翻墙
  - Mac
  - 苹果VPN
  - 教程
  - 节点订阅
description: 小火箭点了加号还要填地址和密码？看图找 Subscribe 订阅入口，分清节点、配置和 App 更新，排查整组超时或只有一个网站打不开。
---

机场只给了一条链接，小火箭怎么还要填服务器地址、端口和密码？

点一下最上面的 **「类型」**，把图里打勾的 `Shadowsocks` 换成 **`Subscribe`**，就有地方粘贴了。已经装好的朋友直接看[这两张图](#shadowrocket-官方界面)。

<!-- more -->

<ToolGuideHeader tool="shadowrocket" />

## 下载小火箭 {#_1-下载与安装}

[美区 App Store 的 Shadowrocket](https://apps.apple.com/us/app/shadowrocket/id932747118) 卖 **2.99 美元**，认准开发者 **Shadow Launch Technology Limited**，当前版本需要 iOS 15 或 iPadOS 15 及以上。其他地区的价格和上架情况看你自己商店的页面。

这个钱只买了软件。第一次打开，服务器列表空空的，得自己往里加节点。还没买的可以先看看[机场提供哪种订阅](/posts/vpn/#ios-subscription)。有 Clash 订阅、手机系统又在 iOS 15 以上的，也能用免费的 [Clash Mi](/blog/clashmi/)。

安卓手机看 [Clash Meta for Android](/article/eh8f4n86/) 或 [v2rayNG](/blog/v2rayng/)。网上的「小火箭 APK」跟这款 App Store 应用是两回事。

## 给小火箭添加订阅 {#_2-导入机场订阅}

<span id="从服务商后台复制哪条链接"></span>

### 先看拿到的是什么

| 机场给了什么 | 在小火箭里点哪里 |
| --- | --- |
| Shadowrocket 订阅，或注明支持小火箭的通用订阅 | 首页右上角 `＋`，类型选 `Subscribe` |
| 一个节点的二维码 | 首页左上角扫码，确认识别的是自己要添加的节点 |
| `.conf` 分流配置文件 | 底部「配置」，按[规则教程](/blog/shadowrocket-rules-config/)操作，这个文件管分流 |

在机场官网后台找到「复制订阅」。有好几个按钮就选「Shadowrocket」。点完以后地址已经在剪贴板里了，别又复制一次浏览器地址栏，那是会员中心的网址。

<span id="shadowrocket-官方界面"></span>

### 看图找 Subscribe

回到小火箭首页。图里**左边是扫码，右边的加号才是添加订阅**。底下文件夹模样的 `Config` 先不用点。

![Shadowrocket 首页，左上角扫码，右上角加号添加服务器 =314x557](https://image.ermao.net/images/article/z747kgjd/20260803_081222-218337.png)

点 `＋` 后再点「类型」（Type），选图里的第三项 **Subscribe**。如果顺序有变化，认英文名字就行。

![Shadowrocket 的类型列表，现在勾选的是 Shadowsocks，订阅要选下面的 Subscribe =314x557](https://image.ermao.net/images/article/z747kgjd/20260803_081222-3556fe.png)

把整条地址粘进 `URL`。备注随便填，我建议直接写机场名字。等手机上有两三家机场，想单独更新其中一家，就不用挨个展开找了。

点右上角「完成」（Done），回首页，展开刚加的那一组。**看到一排节点名，这一步就好了。**

只有分组名，底下一个节点都没有？在订阅这一行向右滑，点「更新」。还没出来，再看[更新订阅](#_5-常见问题排查)。

## 选个节点试试 {#_3-选择节点并连接}

1. 点「连通性测试」（Connectivity Test），选一个测出延迟的节点。看节点名前面的小圆点，确认刚才点的那个已经选上。
2. 「全局路由」（Global Routing）先选「配置」（Config），打开首页最上面的开关。
3. 第一次开，iPhone 会提示添加 VPN 配置。确认是刚才打开小火箭弹出来的，再点允许，按系统提示验证。普通订阅用不着另外装根证书。

想用它看视频，就找个视频播一段，往后拖一下试试。显示几十毫秒是测试地址的延迟，不能告诉你这个视频能不能播。用完关掉首页开关，下次不用再粘贴订阅。

### 只有一个网页打不开，怎么查？ {#_4-路由模式怎么选}

先记住当前节点。把「全局路由」从「配置」临时换成「代理」（Proxy），在 Safari 新开标签试同一个网址，试完**恢复原来的路由模式**。

| 试完的结果 | 下一步 |
| --- | --- |
| 换成「代理」能打开 | 回「配置」再试，按[这几步看命中记录](/blog/shadowrocket-rules-config/#配置分流规则前后效果对比)。有些网站用的是单独的代理分组。 |
| 还是打不开 | 保持网址不变，换个地区的节点试试，顺便确认网站本身有没有故障。 |
| 连平常直连的网站也打不开 | 先关小火箭，看看手机本身能不能上网。 |

这儿的「配置」是**按规则上网**。机场订阅管的是有哪些节点。用着没问题，完全可以先用原来的规则。

## 机场说要更新，更新哪儿？ {#_5-常见问题排查}

**换了一批节点。** 在首页找到机场那一行，点旁边的更新按钮，或者向右滑选「更新」。更新后展开看看新增的节点在不在。注意别滑到下面的单个节点上。

**订阅域名失效，或者自己重置了订阅。** 回机场后台重新复制完整地址，[另加一组](#_2-导入机场订阅)，备注里多写一个「新」字。等新组里的节点能连，再处理旧组。还是空的，就查套餐是否到期、流量还剩多少、链接是否支持小火箭。

**分流配置有变化。** 点底部「配置」，照[这份更新对照表](/blog/shadowrocket-rules-config/#检查配置自动更新-别和节点订阅混淆)操作。改过规则的先留个副本。

<span id="rocket-update"></span>

### App Store 要我输入别人的账号密码

更新小火箭本身才需要去 App Store。以前借别人的账号下过，更新时可能还会要求用那个账号。**不要立即卸载。先导出订阅与配置**，确认自己的账户能够重新下载，再考虑重装。

用原来购买的账号打开 App Store，点头像 →「App 和购买记录」→「你的 App」，搜 `Shadowrocket`。苹果的[重新下载说明](https://support.apple.com/zh-cn/102417)和[找不到已购项目的几种情况](https://support.apple.com/zh-cn/108105)里有具体步骤。换了购买账号，可能需要重新付费。

家里已经有人买过？App Store 标明支持家人共享。家庭成员采用相同的 Apple 账户国家或地区、开启购买项目共享后，可以用自己的账号在家人的已购项目中下载（以实际可用为准）。[苹果家人共享操作说明](https://support.apple.com/zh-cn/102599)。

别为了更新一个软件，把别人的 Apple ID 登到手机设置或 iCloud 里。这里有[共享账号的风险说明](/blog/freeappleid/)和 [Apple 账户安全说明](https://support.apple.com/zh-cn/102614)。

<a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link">查看 Apple ID 商品类别（推广）</a>。本站未核实具体商品，有 Apple ID 不代表该账号买过小火箭。建议用自己的账号。

## 节点超时

一个节点超时，换个不同地区的试试，没必要把整份订阅删掉。要是开关一打开就自己关了，先看看有没有选中节点，刚才添加 VPN 配置时有没有点允许。

麻烦的是整整一排全都超时。关掉小火箭，确认手机本身能上网。再挑**同一个节点**，用家里的 Wi-Fi 测一次，关掉 Wi-Fi 换成手机流量再测一次。

假如换成手机流量就好了，找机场客服时可以这么说：

> 晚上 9 点，家里电信宽带，连 Wi-Fi 全超时。同一个节点换成手机流量能连。

再带上 iOS 和小火箭的版本，比单独丢一张满屏超时的截图过去有用。

<span id="_6-安全与隐私边界"></span>

截图记得遮住订阅地址、节点链接和二维码。订阅真发到群里了，光撤回消息不保险，别人可能已经保存了。到机场后台重置，确认旧链接失效，再把各台设备换成新地址。找不到重置入口就联系机场客服。

## 相关文章 {#_7-延伸阅读}

[月付套餐与订阅格式](/posts/vpn/#monthly-airport-plans) · [机场套餐和风险对比](/posts/vpn/) · [手机翻墙教程](/blog/how-to-vpn-on-mobile/)

*两张界面图来自 2026 年 8 月整理的 App Store 页面。菜单及操作参考 [Shadowrocket 使用手册](https://github.com/LOWERTOP/Shadowrocket)和[小火箭版本公告](https://t.me/ShadowrocketNews/1666)，没有重做真机测试。*

<script setup>
import ToolGuideHeader from '@source/.vuepress/components/ToolGuideHeader.vue'
</script>
