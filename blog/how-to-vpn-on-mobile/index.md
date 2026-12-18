---
url: /blog/how-to-vpn-on-mobile/index.md
description: >-
  安卓 Clash Meta、苹果 Clash Mi 和 Shadowrocket 分别在哪儿添加订阅？对照机场给的链接选应用，检查 VPN 权限，排查
  Wi-Fi 能用、移动数据不通的问题。
---
电脑上已经能用了，拿起手机，是把电脑上的二维码扫一下，还是回机场后台复制一次？

看二维码是从哪儿来的。右键分享「香港 01」，扫完通常就多这一个节点。想把整排节点都搬过来，以后还能更新，就去后台复制**订阅链接**。

## 手机上订阅往哪儿填？ {#翻墙前的准备工作}

| 手机上装的 | 订阅粘到哪儿 |
| --- | --- |
| [Clash Meta](/article/eh8f4n86/) | 配置 → ＋ → URL |
| [Clash Mi](/blog/clashmi/) | 我的配置 → ＋ → 添加配置链接 |
| [小火箭](/article/z747kgjd/) | ＋ → 类型选 `Subscribe` → URL |
| [v2rayNG](/blog/v2rayng/) | 左上角 → 订阅分组 → ＋ |
| [sing‑box](/blog/sing-box-android/) | 配置 → ＋ → 手动创建 → 远程 |

安卓的 Clash Meta 和苹果的 Clash Mi 都选「Clash 订阅」。小火箭选「Shadowrocket」，v2rayNG 选「V2Ray」。安卓的 sing-box 要用完整的 JSON 配置。后台只有一个按钮的，先看[通用订阅能用在哪些软件上](/article/jichang-subscription-guide/#_2-看是否支持通用订阅)。

## 安卓手机怎么装？ {#一、-android-安卓-手机如何翻墙}

用手机打开 [Clash Meta 官方项目](https://github.com/MetaCubeX/ClashMetaForAndroid)，在 Releases 里找 APK。型号拿不准，可以对着[安卓安装图解](/article/eh8f4n86/)挑。

1. 复制 Clash 订阅，打开「配置 → ＋ → URL」。名称可以填机场名，下面的网址粘贴刚才复制的链接。
2. 点右上角保存。回到列表，**再点一下刚保存的那一项**，看它有没有被选中。
3. 回首页点启动。第一次系统会询问 VPN 连接权限，确认是自己刚打开的应用再允许。到「代理」里挑节点，打开常用网页试一下。

想让安卓和电脑的界面一样，可以用 [FlClash](/blog/flclash/)。想像开关 Wi-Fi 那样从手机顶部拉下来点一下就连，看看 [Bettbox 的快捷开关](/blog/bettbox-android-quick-settings/)。

## iPhone 和 iPad 怎么装？ {#二、-ios-iphone-ipad-手机如何翻墙}

先用自己的 App Store 账号看看商店里有没有这款软件。下面的链接指向美区，能不能下载取决于账号所属的商店和设备系统版本。

### 有 Clash 链接，用 Clash Mi

打开 [Clash Mi 商店页](https://apps.apple.com/us/app/clash-mi/id6744321968)。装好后到「我的配置 → ＋ → 添加配置链接」，粘贴地址，保存后选中。回首页打开连接开关，按系统提示允许添加 VPN 配置。

如果点开加号，下面有好几个选项，看[这几张图](/blog/clashmi/#第-1-步-把订阅链接导进去)。

### 已经买过小火箭 {#\_2-下载-shadowrocket-小火箭}

[Shadowrocket](https://apps.apple.com/us/app/shadowrocket/id932747118) 是付费应用，开发者是 Shadow Launch Technology Limited。以前买过的，先用当时购买的账号查购买记录。**换了手机，不用先把旧手机上的小火箭删掉。**

从机场后台复制小火箭订阅。点首页右上角的「＋」，点一下最上面的「类型」，换成 `Subscribe`。这时下面会出现 URL，粘贴后点「完成」。

回首页展开订阅，选个节点，「全局路由」先选「配置」，打开顶部开关。找不到 URL 的，看[小火箭的界面截图](/article/z747kgjd/#shadowrocket-官方界面)。

**关于共享账号。** [临时共享账号](/blog/freeappleid/)不能保证有购买记录或后续更新。不要把别人的账号登进系统「设置」或 iCloud，可能导致设备被锁。只在 App Store 临时使用过的，记得退出并切回自己的账号。

Apple ID 商品类别（推广）。本站未核实具体商品。账号不等于付费应用授权，先确认账号控制权和后续验证方式。

## Wi-Fi 能用，一换流量就不行？ {#常见问题解答-faq}

先不换节点。关掉 Wi-Fi，断开客户端，用移动数据打开一个平时不用代理也能看的网页。

* **普通网页也打不开**，先查信号、套餐和浏览器的移动数据权限。
* **普通网页能开**，看客户端有没有被禁止使用移动数据。重新连接后，仍然用原来的节点打开同一页。只有这个节点不行，再换同地区的另一个对照。
* **刚连上就断**，看看手机上有没有另一个 VPN、加速器或用本地 VPN 过滤广告的应用。先确认哪个在接管连接，单位管理的配置别随手删。
* **能看网页，微信图片反而慢了**，查一下这个域名走的线路。Clash 的「规则」和[小火箭的「配置」](/blog/shadowrocket-rules-config/)都得看实际匹配结果。

状态栏出现 VPN 图标，说明手机建起了 VPN 连接。你要看的那一页到底能不能打开，还得亲自试一下。排查完到客户端里关掉连接，再看网络有没有恢复。

### 换了机场，怎么还是「香港 01」？

看一眼当前的订阅名称。好几家机场都管第一个节点叫「香港 01」。用 [Karing](/blog/karing/) 的，可以把两份订阅分别改成「包月」「备用」。用 [Hiddify](/blog/hiddify/) 的，先在首页切换配置，再进节点列表选线路。

[自己搭的节点](/blog/3x-ui-vless-reality/) · [机场套餐表](/posts/vpn/) · [电脑上用同一个订阅](/blog/how-to-vpn-on-computer/) · [其他软件下载和版本](/article/fanqiang-tools/)
