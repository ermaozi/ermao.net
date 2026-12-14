---
title: Clash 规则配置进阶教程：订阅前置规则、规则集与扩展脚本
createTime: 2026/02/28 14:11:48
updateTime: 2026/12/14 23:19:37
pageClass: reader-page
permalink: /blog/clash-rules-config/
tags:
  - Clash
  - 科学上网
  - 翻墙教程
  - 规则配置
  - Clash Verge Rev
description: 按 Clash Verge Rev 当前扩展机制配置 Loyalsoldier 规则集，通过订阅前置规则或保留原配置的脚本分流，检查代理组、最终配置与命中日志。
---

一个网站打开很慢，怎么知道该不该加规则？在 Clash Verge Rev 的「连接」里看它走了哪里。**已经直连，就不用再加直连规则。** 走错了出口，先改一个域名试试。

<!-- more -->

<nav class="reader-jumps" aria-label="本文导航"><a href="#single-domain">单个域名</a> <a href="#rule-set-guide">规则集</a> <a href="#可选-跨订阅使用扩展脚本">多订阅脚本</a> <a href="#如何确认规则是否配置成功">没生效？</a></nav>

<span id="什么是-clash-规则-为什么一定要配"></span>
<span id="single-domain"></span>

## 只改一个域名，怎么加前置规则？

以下用桌面版举例。还没导入订阅，先看 [Clash Verge Rev 安装与配置](/article/0gematwc/)。操作前备份这个订阅的自定义规则、扩展配置和脚本。

1. **找出真正要改的域名。** 切到[规则模式](https://www.clashverge.dev/guide/term.html)，重新打开目标网页。在「连接」中记下域名、命中规则和策略。
2. **只在当前订阅加一条。** 右键正在使用的订阅，选择[编辑规则](https://www.clashverge.dev/guide/rules.html)，在前置区域添加一条直连规则。

| 字段 | 怎么填 |
| --- | --- |
| 类型 | `DOMAIN`，精确匹配 |
| 内容 | `www.example.com`，换成刚才看到的完整域名 |
| 策略 | `DIRECT`，走本地网络 |

<div class="reader-checkpoint">

**保存并应用后，确认新连接。** 重新访问目标网页，在「连接」里查同一个域名。命中刚加的 `DOMAIN`，策略显示 `DIRECT`，才说明这条规则生效。已有连接可能沿用旧策略。

</div>

需要撤销时，回到同一订阅的前置区域删掉这条规则，再次应用。别直接修改订阅原文件，更新时容易被覆盖。

<span id="clash-规则的工作原理-大白话版"></span>

## 为什么同一个网站会命中不同的规则？

一个网页可能从 `www.example.com` 加载正文，从 `img.example.com` 加载图片。前面的规则只管正文这个域名，图片仍按原订阅分流。

- **精确匹配**用 `DOMAIN`。只填域名，不带 `https://`、端口或路径。
- **连同子域名一起改**用 `DOMAIN-SUFFIX`。填 `example.com` 能匹配它本身和两个示例子域名，不会匹配 `notexample.com`。

规则按顺序从上到下匹配。假如你希望图片走订阅里的「节点选择」组、其余子域名直连，顺序应当像下面这样。先确认订阅真的有同名组。

```text
DOMAIN,img.example.com,节点选择
DOMAIN-SUFFIX,example.com,DIRECT
```

把这两行对调，图片也会先命中 `DOMAIN-SUFFIX`，跟着走直连。原订阅末尾的 `MATCH` 用来处理剩下的请求，例外要放在它前面。具体匹配条件和 UDP 例外见 [Mihomo 路由规则](https://wiki.metacubex.one/config/rules/)。

<span id="推荐规则库-loyalsoldier-clash-rules"></span>
<span id="_1-规则精准度极高"></span>
<span id="_2-每日自动更新"></span>
<span id="_3-按内核确认兼容性"></span>
<span id="_3-步配置-clash-分流规则-clash-verge-rev"></span>
<span id="rule-set-guide"></span>

## 一批域名交给规则集，先试一组

[Loyalsoldier/clash-rules](https://github.com/Loyalsoldier/clash-rules) 维护了多份名单。下面让[局域网相关域名](https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/private.txt)走直连。**「扩展配置」里定义名单，「编辑规则」里指定走法。** 订阅里已有同类规则集，先查顺序，避免重复添加。

::: details 查看项目页面和旧版客户端入口示意图

![Loyalsoldier clash-rules GitHub 截图 =900x784](https://image.ermao.net/images/blog/clash-rules-config/20260228_141256-b26939.png)

下图展示旧版全局入口。只改一个订阅时，在该订阅的右键菜单中操作。

![历史版本的扩展配置入口参考 =900x697](https://image.ermao.net/images/blog/clash-rules-config/20260228_141318-51a08a.png)

:::

### 第 1 步：为当前订阅添加规则集

右键当前订阅，进入「扩展配置」。把下面这段合并进去。已有 `rule-providers:` 时，只加它下面的条目。名称和缓存路径要与已有条目错开。

```yaml
rule-providers:
  local-ls-private:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/private.txt"
    path: ./ruleset/local-ls-private.yaml
    interval: 86400
```

**扩展配置里不要再写一张 `rules` 表。** 按 [Verge 扩展说明](https://www.clashverge.dev/guide/extend.html) 和 [v2.5.8 合并源码](https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.5.8/src-tauri/src/enhance/merge.rs)，列表会整体替换。`prepend-rules` 和 `prepend-rule-providers` 也不能当作这里的追加指令。

### 第 2 步：在“编辑规则”中前置引用

回到**同一订阅**右键菜单，点「编辑规则」。在前置区添加下列规则，三段依次对应类型、规则集名和策略。

```text
RULE-SET,local-ls-private,DIRECT
```

这里的 `local-ls-private` 必须与上一步的名称完全一致。想换一份名单时，两处一起改，并按 [Mihomo 规则集文档](https://wiki.metacubex.one/config/rule-providers/) 选对 `behavior`。

### 第 3 步：应用并验证

重新应用订阅，确认内核加载成功、规则集已下载。用清单里你平时访问的管理域名测试，查看**新连接**是否命中 `local-ls-private` 并直连。只用数字 IP 打开后台，测不到这条域名规则。

要撤销，**先删除引用，再删除定义**，避免留下找不到名单的规则。重新应用后复查原订阅能否正常使用。

::: details 需要更多名单？展开查看 11 组定义、匹配顺序和用途

这是上面单组示例的完整版本，已经包含 `local-ls-private`。按需挑选每组定义及对应的引用，别把同一组加两次。原订阅里更具体的例外要保留在宽泛规则之前。

| 怎么走 | 选择哪些名单 |
| --- | --- |
| 直连 | 应用 `applications`、局域网域名 `private`、Apple 服务 `icloud` 和 `apple`、直连域名 `direct` |
| 按 IP 直连 | 局域网 `lancidr`、中国大陆 `cncidr` |
| 用已有代理组 | 域名 `google` 和 `proxy`、Telegram IP 段 `telegramcidr` |
| 拦截 | 广告和跟踪域名 `reject` |

**扩展配置用下面的 YAML。**

```yaml
rule-providers:
  local-ls-reject:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/reject.txt"
    path: ./ruleset/local-ls-reject.yaml
    interval: 86400

  local-ls-icloud:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/icloud.txt"
    path: ./ruleset/local-ls-icloud.yaml
    interval: 86400

  local-ls-apple:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/apple.txt"
    path: ./ruleset/local-ls-apple.yaml
    interval: 86400

  local-ls-google:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/google.txt"
    path: ./ruleset/local-ls-google.yaml
    interval: 86400

  local-ls-proxy:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/proxy.txt"
    path: ./ruleset/local-ls-proxy.yaml
    interval: 86400

  local-ls-direct:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/direct.txt"
    path: ./ruleset/local-ls-direct.yaml
    interval: 86400

  local-ls-private:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/private.txt"
    path: ./ruleset/local-ls-private.yaml
    interval: 86400

  local-ls-telegramcidr:
    type: http
    behavior: ipcidr
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/telegramcidr.txt"
    path: ./ruleset/local-ls-telegramcidr.yaml
    interval: 86400

  local-ls-cncidr:
    type: http
    behavior: ipcidr
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/cncidr.txt"
    path: ./ruleset/local-ls-cncidr.yaml
    interval: 86400

  local-ls-lancidr:
    type: http
    behavior: ipcidr
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/lancidr.txt"
    path: ./ruleset/local-ls-lancidr.yaml
    interval: 86400

  local-ls-applications:
    type: http
    behavior: classical
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/applications.txt"
    path: ./ruleset/local-ls-applications.yaml
    interval: 86400
```

**前置引用按下面的顺序逐条核对。** 把 `YOUR_EXISTING_GROUP` 换成订阅中真实的代理组名。`DIRECT` 和 `REJECT` 是内置策略，`PROXY` 未必是现成组名。尾部两条 `GEOIP` 是独立规则，原订阅已有对应规则时可以省去。

```text
RULE-SET,local-ls-applications,DIRECT
RULE-SET,local-ls-private,DIRECT
RULE-SET,local-ls-reject,REJECT
RULE-SET,local-ls-icloud,DIRECT
RULE-SET,local-ls-apple,DIRECT
RULE-SET,local-ls-google,YOUR_EXISTING_GROUP
RULE-SET,local-ls-proxy,YOUR_EXISTING_GROUP
RULE-SET,local-ls-direct,DIRECT
RULE-SET,local-ls-lancidr,DIRECT
RULE-SET,local-ls-cncidr,DIRECT
RULE-SET,local-ls-telegramcidr,YOUR_EXISTING_GROUP
GEOIP,LAN,DIRECT
GEOIP,CN,DIRECT
```

:::

### 可选：跨订阅使用扩展脚本

需要给几个订阅批量加上面 11 组规则时，可以改用 [全局扩展脚本](https://www.clashverge.dev/guide/script.html)。手动添加和脚本二选一，避免重复插入。

::: details 展开脚本和使用前要换的两处名称

先备份全局脚本。已有 `main` 就合并逻辑，别再定义第二个 `main`。把 `policies` 中左边的 `YOUR_PROFILE_A` 换成订阅名称，右边的 `YOUR_EXISTING_GROUP_A` 换成该订阅实际的代理组名称。第二个订阅同理，名称要能区分两份配置。

未列出的订阅原样返回。脚本保留原规则集和规则顺序，遇到同名规则集或找不到代理组时会报错。另行检查缓存路径是否和现有条目冲突。

```javascript
function main(config, profileName) {
  const policies = {
    "YOUR_PROFILE_A": "YOUR_EXISTING_GROUP_A",
    "YOUR_PROFILE_B": "YOUR_EXISTING_GROUP_B"
  };
  if (!Object.prototype.hasOwnProperty.call(policies, profileName)) return config;
  const policy = policies[profileName];
  if (!Array.isArray(config.rules) || !Array.isArray(config["proxy-groups"]) ||
      !config["proxy-groups"].some(group => group.name === policy)) {
    throw new Error("Check existing rules and the selected proxy group");
  }
  const existing = config["rule-providers"] || {};
  if (typeof existing !== "object" || Array.isArray(existing)) {
    throw new Error("Invalid rule-providers object");
  }
  const specs = [
    ["applications", "classical", "DIRECT"],
    ["private", "domain", "DIRECT"],
    ["reject", "domain", "REJECT"],
    ["icloud", "domain", "DIRECT"],
    ["apple", "domain", "DIRECT"],
    ["google", "domain", policy],
    ["proxy", "domain", policy],
    ["direct", "domain", "DIRECT"],
    ["lancidr", "ipcidr", "DIRECT"],
    ["cncidr", "ipcidr", "DIRECT"],
    ["telegramcidr", "ipcidr", policy]
  ];
  const additions = {};
  const rules = [];
  for (const [name, behavior, target] of specs) {
    const key = "local-ls-" + name;
    if (Object.prototype.hasOwnProperty.call(existing, key)) {
      throw new Error("Provider name already exists: " + key);
    }
    additions[key] = {
      type: "http", behavior,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/" + name + ".txt",
      path: "./ruleset/" + key + ".yaml", interval: 86400
    };
    rules.push("RULE-SET," + key + "," + target);
  }
  rules.push("GEOIP,LAN,DIRECT", "GEOIP,CN,DIRECT");
  config["rule-providers"] = Object.assign({}, existing, additions);
  config.rules = rules.concat(config.rules);
  return config;
}
```

订阅扩展可能继续改写全局脚本的结果。每个订阅都要单独检查。撤销时恢复备份的全局脚本，重新应用配置。示例只做静态与逻辑验证。

:::

<span id="配置成功后体验变化"></span>

## 如何确认规则是否配置成功？

先在「连接」里找一条新请求，再按下面的现象查。需要核对最终规则时，在「设置 → Verge 高级设置 → 当前配置」查看合并结果。版本不同，入口名称可能不同。

| 你看到了什么 | 下一步查哪里 |
| --- | --- |
| 找不到请求 | 确认应用发起了新连接，再查系统代理、TUN 或应用的代理设置 |
| 命中别的规则 | 核对实际域名、[规则模式](https://www.clashverge.dev/guide/term.html)和规则顺序 |
| 找不到规则集或代理组 | 比对引用、定义和策略名，查下载状态与内核加载日志 |
| 旧规则消失 | 看扩展配置有无写入整张 `rules` 表。恢复备份，复查原规则和末尾的 `MATCH` |
| 命中正确仍打不开 | 检查组内选中的节点和目标服务。规则无法保证流媒体解锁或改变 IP 信誉 |

::: details 查看当前配置的界面示意图

截图求助前，遮住订阅地址、节点密码等私密信息。

![查看最终合并配置的界面示例 =900x721](https://image.ermao.net/images/blog/clash-rules-config/20260228_141336-94acd7.png)

:::

## 常见问题

### 配完规则后某些网站打不开怎么办？

先撤回最近加的规则，重新应用后再试一次。若网页能打开但图片或登录失败，分别查资源和登录服务的域名有没有命中 `REJECT`。确认是误判后，只给需要的完整域名加例外。

### 手机端 Clash 也能配规则吗？

[Android 客户端](/article/eh8f4n86/) 要核对内核支持的格式和编辑入口。iOS 用户可以看 [Shadowrocket 安装教程](/article/z747kgjd/) 和 [小火箭分流规则](/blog/shadowrocket-rules-config/)，不要照搬桌面版扩展配置。

### 规则会自动更新吗？

`interval: 86400` 表示每 24 小时尝试更新。[上游构建流程](https://github.com/Loyalsoldier/clash-rules/blob/master/.github/workflows/run.yml)说明名单如何生成，本机有没有更新成功，还要看客户端下载时间和加载结果。

## 延伸阅读

- 电脑安装与配置 · [Windows 与 Mac](/blog/how-to-vpn-on-computer/) · [macOS 详解](/article/6vxkmmuh/)
- 手机安装与配置 · [Android 与 iOS](/blog/how-to-vpn-on-mobile/) · [App Store 共享账号风险](/blog/freeappleid/)
- 还缺订阅 · [套餐价格和风险对比](/posts/vpn/)
