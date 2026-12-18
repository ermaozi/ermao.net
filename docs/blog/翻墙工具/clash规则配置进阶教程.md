---
title: Clash 规则配置进阶教程：订阅前置规则、规则集与扩展脚本
createTime: 2026/02/28 14:11:48
updateTime: 2026/12/18 08:21:53
pageClass: reader-page
permalink: /blog/clash-rules-config/
tags:
  - Clash
  - 科学上网
  - 翻墙教程
  - 规则配置
  - Clash Verge Rev
description: 给 www.ermao.net 加了一条直连规则，博客里的图片也会直连吗？拿这个博客和家里的路由器举例，讲讲 Clash Verge Rev 的前置规则、规则集和扩展脚本。
---

就拿我这个博客举个例子。大家现在看的这篇文章在 `www.ermao.net`，文章里那几张截图，我放在了 `image.ermao.net`。

<!-- more -->

假如我想在自己电脑上直连这个博客，可以在 Clash 里加这么一条规则。

```text
DOMAIN,www.ermao.net,DIRECT
```

好了，文章直连了，图片呢？

图片还得看你订阅里其他的规则怎么写。上面这行只管 `www.ermao.net`，多一个字母少一个字母都不行，更何况我还把 `www` 换成了 `image`。

<span id="什么是-clash-规则-为什么一定要配"></span>
<span id="single-domain"></span>

## 只改一个域名，怎么加前置规则？

这里拿 [Clash Verge Rev](/article/0gematwc/) 举例。打开[「连接」](/article/0gematwc/#测试)，在浏览器里重新访问一下我的博客，回到「连接」里搜 `ermao.net`，看看文章和图片分别走的哪条规则。要是本来就直连，那连上面这行都省了。

改过自定义规则、扩展配置或者脚本的同学，动手前记得备份。

| 这次想改什么 | 在哪儿改 |
| --- | --- |
| 只让博客正文直连 | 在下面的「编辑规则」里加一条 `DOMAIN` |
| 连图片和其他子域名也想直连 | 把同一条换成 [`DOMAIN-SUFFIX`](#为什么同一个网站会命中不同的规则) |
| 有人已经整理好了一份域名表 | [先引入名单，再加引用它的规则](#一批域名交给规则集-先试一组) |

想自己加一条的话，在「订阅」里右键你正在用的那份订阅，点[编辑规则](https://www.clashverge.dev/guide/rules.html)。选前置，按下面这样填。

| 编辑规则 | 填写内容 |
| --- | --- |
| 类型 | `DOMAIN` |
| 内容 | `www.ermao.net` |
| 策略 | `DIRECT` |

域名就填域名。把地址栏里的 `https://www.ermao.net/blog/clash-rules-config/` 整个复制进去，Clash 可匹配不上。

保存并应用，记得用[规则模式](https://www.clashverge.dev/guide/term.html)。开个隐私窗口，打开 `https://www.ermao.net/`，在「连接」里搜完整域名。看看规则是不是刚才那条 `DOMAIN`，链路是不是 `DIRECT`。原来已经连上的，可能还在走原来的节点。

我这里特意选了「编辑规则」。要是直接把订阅文件打开改一通，等机场更新一下订阅，刚才改的东西可能就全没了。试完了想删掉，回到刚才加规则的地方删掉那一行，重新应用就行。

<span id="clash-规则的工作原理-大白话版"></span>

## 为什么同一个网站会命中不同的规则？

回到开头那几张图片。要是我连图片也想直连，当然可以再加一条 `DOMAIN,image.ermao.net,DIRECT`。

我以前还用过 `blog.ermao.net`，后来[把博客搬了家](/article/jqtuqouj/)，给老链接做了个 301 跳转。再算上不带 www 的 `ermao.net`，这就四条了。

懒得一个一个写，把上面那条换成下面这条就行。

```text
DOMAIN-SUFFIX,ermao.net,DIRECT
```

这样 `ermao.net` 本身和它下面的子域名就都管了。别人注册个 `notermao.net`，跟我可没什么关系，也匹配不上。

还有一种情况，偏偏就想让图片走代理，其余的直连。假设订阅里有个代理组叫「节点选择」，写法如下。这里的 `img.example.com` 和 `example.com` 换到我这个博客上，分别就是 `image.ermao.net` 和 `ermao.net`。

```text
DOMAIN,img.example.com,节点选择
DOMAIN-SUFFIX,example.com,DIRECT
```

这两行的顺序不能反过来。Clash 是从上往下找的，如果把第二行挪到前面，`img.example.com` 也属于 `example.com` 的子域名，已经直连了，哪还有第一行什么事。

这也是刚才让大家选「前置」的原因。订阅最后要是有条 `MATCH` 兜底，你把自己的规则加到它后面，等到明年也轮不到它。其他写法和 UDP 的特殊情况可以看 [Mihomo 的说明](https://wiki.metacubex.one/config/rules/)。

<span id="推荐规则库-loyalsoldier-clash-rules"></span>
<span id="_1-规则精准度极高"></span>
<span id="_2-每日自动更新"></span>
<span id="_3-按内核确认兼容性"></span>
<span id="_3-步配置-clash-分流规则-clash-verge-rev"></span>
<span id="rule-set-guide"></span>

## 路由器的域名，拿现成的规则集来用 {#一批域名交给规则集-先试一组}

几个域名自己写写就行了。换成一堆不同的域名，比如小米路由器的 `miwifi.com` 和华硕的 `router.asus.com`，总不能把整个 `.com` 都给直连了吧。

好在有人已经整理过了。点开 [Loyalsoldier/clash-rules](https://github.com/Loyalsoldier/clash-rules) 里的 [private.txt](https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/private.txt)，搜一下刚才说的两个域名，就知道这个文件是干嘛用的了。

::: details 规则库和旧版界面的截图

![Loyalsoldier clash-rules GitHub 截图 =900x784](https://image.ermao.net/images/blog/clash-rules-config/20260228_141256-b26939.png)

下图是以前的全局入口。只改一份订阅的话，右键那份订阅操作就可以了。

![历史版本的扩展配置入口参考 =900x697](https://image.ermao.net/images/blog/clash-rules-config/20260228_141318-51a08a.png)

:::

### 第一步，把名单加到订阅里 {#第-1-步-为当前订阅添加规则集}

右键订阅，点「扩展配置」。我给刚才那个文件起了个名字，叫 `local-ls-private`。

```yaml
rule-providers:
  local-ls-private:
    type: http
    behavior: domain
    url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/private.txt"
    path: ./ruleset/local-ls-private.yaml
    interval: 86400
```

如果你原来的配置里已经有 `rule-providers:` 了，第一行就别复制了，从第二行开始加进去。注意缩进，名字和保存文件的路径也别跟已有的重复。

这里要多说一句，别顺手把 `rules:` 也写进来，不然你加了一条规则，原来那一大堆反倒没了。Verge 的扩展配置会把这个列表整个替换掉。老教程里的 `prepend-rules` 和 `prepend-rule-providers` 在这里也起不到追加的作用。感兴趣的同学可以翻翻[官方说明](https://www.clashverge.dev/guide/extend.html)和 [v2.6.0 的合并代码](https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.6.0/crates/clash-verge-config-render/src/merge.rs#L4-L29)。

### 第二步，名单里的域名都走直连 {#第-2-步-在-编辑规则-中前置引用}

光告诉 Clash 去哪里下载这份名单，它还不知道碰到这些域名该怎么办。回到刚才那份订阅的「编辑规则」，跟开头一样，加到前面去。

```text
RULE-SET,local-ls-private,DIRECT
```

中间这一段就是上面起的名字。用自己的名字也行，两处得一样。换别的名单时还要看一下文件格式，`behavior` 这一项怎么填，可以参考 [Mihomo 规则集文档](https://wiki.metacubex.one/config/rule-providers/)。

### 第三步，打开路由器后台试试 {#第-3-步-应用并验证}

保存并应用订阅，看看内核有没有报错，规则集有没有下载下来。

比如你平时就用 `miwifi.com` 管理家里的路由器，打开它，到「连接」里看看这次有没有匹配到 `local-ls-private`。如果浏览器本来就绕过了代理，Clash 里压根儿看不到这次访问。拿路由器的 IP 去试，也试不出域名规则有没有生效。

不想用了，把第二步加的规则删了，再删第一步那段配置，重新应用。要是顺序反过来，中间就有一条规则找不到它的名单了。

::: details 其他 10 份名单也想用的话，配置放这里了

下面一共 11 组，已经把上面的 `local-ls-private` 算进去了。需要哪组就拿哪组，订阅里本来就有的不用加两遍。自己单独写的例外放在相应的大名单前面。

| 怎么走 | 选择哪些名单 |
| --- | --- |
| 直连 | 应用 `applications`、局域网域名 `private`、Apple 服务 `icloud` 和 `apple`、直连域名 `direct` |
| 按 IP 直连 | 局域网 `lancidr`、中国大陆 `cncidr` |
| 用已有代理组 | 域名 `google` 和 `proxy`、Telegram IP 段 `telegramcidr` |
| 拦截 | 广告和跟踪域名 `reject` |

这是「扩展配置」里要加的。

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

下面是「编辑规则」里对应的写法。`DIRECT` 和 `REJECT` 可以直接用。`YOUR_EXISTING_GROUP` 得换成你订阅里的代理组名，别看别人的教程写着 `PROXY` 就照抄，你的订阅里还真不一定有个叫 `PROXY` 的组。最后两条 `GEOIP` 是独立的规则，已有的话可以省掉。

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

### 好几份订阅共用一个脚本 {#可选-跨订阅使用扩展脚本}

如果你跟我举的例子一样，只想给一个网站加条规则，下面这段代码就不用看了。手上有好几份订阅，嫌每一份都要重复填上面那 11 组配置太麻烦，可以用 [全局扩展脚本](https://www.clashverge.dev/guide/script.html) 代劳。已经手动加过的就别再跑一遍脚本了。

比如手里有两份订阅，都有香港节点。一份叫「家里」，选节点的组叫「节点选择」。另一份叫「备用」，同一个位置却写着「手动切换」。照搬第一份的组名，换到第二份就会报错。

::: details 代码有点长，点这里展开

备份一下原来的全局脚本。已经有 `main` 函数的，把逻辑合进去，别再写一个同名的函数。

要改的是开头的 `policies`。按刚才的例子，第一行改成 `"家里": "节点选择",`，第二行改成 `"备用": "手动切换"`。左边是「订阅」里显示的名字，右边是「代理」里的组名。组名里要是带个小图标，记得一起复制。两份订阅同名的话，先给其中一份改个名字。

没写在里面的订阅原样返回。脚本会检查规则集是否重名，也会检查 `./ruleset/` 和 `ruleset/` 这两种写法的文件名冲突。自己改过保存目录的，记得再对一下实际路径。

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
    const file = "ruleset/" + key + ".yaml";
    if (Object.values(existing).some(item =>
        item && (item.path === file || item.path === "./" + file))) {
      throw new Error("Provider path already exists: " + file);
    }
    additions[key] = {
      type: "http", behavior,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/" + name + ".txt",
      path: "./" + file, interval: 86400
    };
    rules.push("RULE-SET," + key + "," + target);
  }
  rules.push("GEOIP,LAN,DIRECT", "GEOIP,CN,DIRECT");
  config["rule-providers"] = Object.assign({}, existing, additions);
  config.rules = rules.concat(config.rules);
  return config;
}
```

想撤销的话，换回备份的脚本并重新应用。

:::

**怎么知道换订阅时，脚本也跟着换了代理组？** 打开「设置 → Verge 高级设置 → 当前配置」，搜 `RULE-SET,local-ls-google`。

- 选「家里」时，后面应该是 `节点选择`。换成「备用」，再打开「当前配置」，同一行的末尾就该变成 `手动切换`。
- 再切到一份没写进 `policies`、原本也没加过这些名单的订阅，这一行就搜不到了。

拿两份模拟订阅在本地用 Node.js 跑了一遍这个例子。原来只有开头那条博客直连规则和最后的 `MATCH`，跑完多了 11 条 `RULE-SET` 和 2 条 `GEOIP`。**博客那条规则还在，却从第 1 条排到了第 14 条。**

要是前面有个名单已经收录了这个域名，后面的直连规则就轮不上了。真想让它优先，就把脚本里的 `const rules = [];` 换成下面这一行。「编辑规则」里原来那条重复的就不用留了。

```js
const rules = ["DOMAIN,www.ermao.net,DIRECT"];
```

把这份结果再交给同一个脚本，会报 `Provider name already exists: local-ls-applications`，没有再加一遍。遇到这个提示，先查是不是全局和单份订阅都贴了脚本，或者已经手动加过同名的规则集。正常从原订阅重新生成，跟拿上次的结果再跑一次是两回事。

上面试的是脚本怎么改配置。[Verge v2.6.0](https://github.com/clash-verge-rev/clash-verge-rev/blob/v2.6.0/crates/clash-verge-config-render/src/lib.rs#L655-L700) 会先处理「编辑规则」，再跑全局扩展，后面还有订阅自己的扩展。电脑上最后用的哪条规则，还得看下面这两个地方。

<span id="配置成功后体验变化"></span>

## 如何确认规则是否配置成功？

有个地方很容易把人看糊涂。明明加了规则，回头打开机场给的订阅文件，怎么一条都找不到？

因为上面折腾了半天，我们根本没改那份文件。要看 Clash 最后用的是什么，打开「设置 → Verge 高级设置 → 当前配置」。不同版本的菜单名字可能有点出入。

![查看最终合并配置的界面示例 =900x721](https://image.ermao.net/images/blog/clash-rules-config/20260228_141336-94acd7.png)

用开头的例子，搜 `ermao.net`，看看它排在谁前面。用的是规则集，搜 `local-ls-private`，一处是名单的定义，另一处是引用它的规则。如果原来订阅里那一长串规则都没了，恢复备份，看看是不是在扩展配置里写了整张 `rules` 表。

如果提示找不到代理组或规则集，先别反复点更新。

- 搜 `local-ls-private` 只找到 `RULE-SET` 那一行，回[第一步](#第-1-步-为当前订阅添加规则集)，看看定义有没有写在当前这份订阅下面。
- 只有 `rule-providers` 里的定义，回[第二步](#第-2-步-在-编辑规则-中前置引用)，检查前置规则。
- 两处都有，先看下载记录和内核日志。如果上面已经有一条更宽的规则匹配到了这个域名，只调整这条例外的位置再试。

配置写进去了，具体访问的时候走的哪条路，还得看「连接」。这里面如果连请求都没有，看看浏览器有没有用系统代理，或者这个应用的流量有没有经过 TUN。[规则模式](https://www.clashverge.dev/guide/term.html)管的是流量进来以后往哪走。

另外，当前配置里可能有你的订阅地址、节点密码。截图给人看的时候，记得打个码。

## 常见问题

### 配完规则后某些网站打不开怎么办？

把刚加的那条撤掉，重新应用，看网站能不能打开。要是文章看得见，图片看不见，拿我这篇来说，去查 `image.ermao.net` 有没有被 `REJECT` 拦掉。登录页面也可能用的是另外一个域名。

如果已经走了你指定的代理组，点进去看看这个组选中了哪个节点。节点本身用不了，改再多规则也没用。分流也改变不了节点 IP 的信誉，不能保证解锁流媒体。

### 手机端 Clash 也能配规则吗？

[Android 客户端](/article/eh8f4n86/) 要看内核支持什么格式，菜单跟电脑版不一定一样。用 iPhone 的同学可以看 [Shadowrocket 安装教程](/article/z747kgjd/) 和[小火箭规则配置](/blog/shadowrocket-rules-config/)，别把 Verge 的扩展配置整段粘过去。

### 规则会自动更新吗？

上面代码里的 `86400` 是秒，算下来刚好一天。Clash 会按这个间隔尝试更新。`private.txt` 等文件是[项目这边生成的](https://github.com/Loyalsoldier/clash-rules/blob/master/.github/workflows/run.yml)，你电脑上有没有下载成功，还得看客户端里显示的更新时间和下载记录。

## 延伸阅读

- [Windows 和 Mac 怎么装](/blog/how-to-vpn-on-computer/) · [macOS 版 Clash Verge Rev](/article/6vxkmmuh/)
- [手机上怎么用](/blog/how-to-vpn-on-mobile/) · [App Store 共享账号的风险](/blog/freeappleid/)
- [机场套餐和价格](/posts/vpn/)
