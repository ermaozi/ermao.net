---
url: /article/fanqiang/index.md
description: 先确认路由器能否导入 OpenVPN 或 WireGuard 配置，再选原厂客户端或 OpenWrt 旁路由。附连接验证与回退步骤。
---
家里只有手机或电脑需要连接，先装客户端。只有一台 Apple TV，也可以先试电视上的 App。需要给游戏机或多台设备统一配置，再考虑在路由器上装 VPN 或代理。































## 先确认设备和配置是否匹配

| 现有条件 | 从这里开始 |
| --- | --- |
| 手机、电脑，或可装客户端的电视 | [按设备选客户端](/article/fanqiang-tools/)；Apple TV 看 [tvOS 安装步骤](/blog/HyperOrbit/#apple-tv) |
| 路由器有 VPN **客户端**，服务商能提供对应配置 | 保留原厂固件，[导入配置](#用原厂-vpn-客户端) |
| 只有 VPN **服务器**，或只拿到了 Clash、VLESS 等订阅 | 不要强行导入。先用客户端；确实需要多台设备走同一路径，再看 [OpenWrt 旁路由](/blog/softrouter/) |

VPN 服务器用于让外面的设备连回家里，不是让家中设备经 VPN 出网。路由器支持 OpenVPN 或 WireGuard，也不代表它能导入 Clash 订阅。先弄清**后台支持什么、手里拿到的是什么**，再选方案。













## 用原厂 VPN 客户端

1. 在设备标签和管理后台记下**完整型号、地区、硬件版本与当前固件版本**。到厂商支持页查这个型号的 VPN 客户端说明，不按品牌猜功能。华为、小米不同型号的支持情况不一样；TP-Link 的菜单以[厂商 VPN 客户端说明](https://www.tp-link.com/us/support/faq/3135/)及实际型号为准。
2. 导出路由器配置，记下当前网络和 DNS 设置。向服务商索取与后台匹配的配置：OpenVPN 常用 `.ovpn` 文件，WireGuard 则按厂商界面导入或填写对端参数。不要把配置文件或私钥上传到第三方转换站。
3. 在 **VPN 客户端**添加配置，先只选一台测试设备（若支持按设备分配）。确认后台已连接，再用那台设备打开原本能访问的网站和目标服务。不要只看“已连接”：同时检查 DNS、实际出口和所需的 IPv6 行为。
4. 不通时先停用刚加的配置，确认原网络恢复。后台没有按设备分配时，不要在家人正用网时直接切换全网。











## 原厂固件不支持怎么办

只需要几台设备时，给它们装客户端或用 [OpenWrt 旁路由](/blog/softrouter/)，两种方式都不用刷现有主路由。旁路由先只接管一台，可以通过恢复该设备的自动 IP 和 DNS 退回。

如果一定要刷，先在 [OpenWrt 官方设备表](https://openwrt.org/toh/start)找到完全匹配的条目，核对首次安装方法、镜像校验值、备份和恢复方案。小米没有统一的“开发者选项”或 SSH 开启流程；这里不提供通用分区写入命令。TP-Link 各硬件版本的镜像可能不同，TFTP 恢复也不是所有设备的首次安装方法。找不到准确文档和恢复方法就不要刷。







## 连接后怎么验收

* **本来能开的网页和局域网设备仍可用**：检查打印机、投屏或 NAS，别只测一个网站。
* **目标设备确实按预期出网**：看路由规则命中和出口；IPv4 与 IPv6 分别核对。按规则直连的网站不一定会显示代理出口。
* **可以退回**：关掉新加的 VPN 配置，或让测试设备恢复原网关与 DNS，再测一次原网络。速度取决于设备、协议和线路，不凭路由器型号承诺跑满带宽。











## 订阅与客户端

已有订阅就先问能否用于路由器、支持哪种协议。现有入口：[FlyBit](https://www.flybit6202.com/#/register?code=MmE2PsQJ)、[CocoDuck](https://www.cocoduck.site/auth/register?code=25c8b515df)、[机场套餐汇总](https://www.ermao.net/posts/vpn)。只用单台设备可以看 [Windows Clash Verge Rev](https://www.ermao.net/article/0gematwc/)、[Android Clash Meta](https://www.ermao.net/article/eh8f4n86/)或 [iPhone 小火箭](https://www.ermao.net/article/z747kgjd/)。
