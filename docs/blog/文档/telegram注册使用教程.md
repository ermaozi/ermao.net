---
title: 2026年最新 telegram（电报、飞机）注册使用教程
createTime: 2025/10/15 01:31:07
updateTime: 2026/12/22 15:24:41
sticky: 98
pageClass: reader-page
permalink: /blog/telegram/
description: 手机卡插在新手机里，Telegram 的验证码却发到了旧手机上。这里把注册、换号、汉化的截图放在一起，顺便说说怎么用电报把手机里的截图传到电脑上。
tags:
  - Telegram
  - 电报
  - 飞机
  - 科学上网
  - VPN
  - 即时通讯
  - Telegram群组
  - Telegram频道
  - Telegram机器人
---

把手机卡从旧手机上拔下来，装到新手机里，登录 Telegram，验证码还有可能发到那台没插卡的旧手机上。

这条[验证码](#login-code)是 Telegram 自己发的消息。旧手机虽然没插卡，连着 Wi-Fi，电报还登着，照样能收到。新手机的短信里倒是一条都没有。

所以换手机的朋友，旧手机上的电报先留着。手机和号码都要换的，可以先看[换号这段](#步骤0-准备工作)。

<!-- more -->

<span id="telegram是什么"></span>

## 下载 Telegram {#步骤1-下载与安装telegram}

平时说的电报、飞机，指的就是 Telegram 这个聊天软件。到[官网](https://telegram.org/apps)选 Android 或者 iPhone 版下载。注册我建议用手机，有些短信验证方式只有官方的手机客户端支持。

<span id="网页版登录不了-还能在电脑上用吗"></span>

注册好以后，电脑上装个 [Telegram Desktop](https://desktop.telegram.org/) 就行了。偶尔用一下的，也可以直接打开[网页版](https://web.telegram.org/)。如果连登录页面都打不开，可以先检查一下网络，我之前整理过一篇[机场推荐与评测](/posts/vpn/)。

iPhone 上已经装了 Telegram，一打开就提示更新，App Store 里又更新不了，这个问题单独写了一篇[文章](/blog/telegram-ios-update/)。尤其是只有这一台手机登着电报的，先别删。

## 注册 Telegram {#telegram注册流程-步骤详解-以移动端为例}

手机号最好用自己的。临时租一个号码，今天能收到验证码，过个一年半载换手机要重新登录，到时候号码在谁手里就不好说了。

之前写过一篇 [9eSIM 使用指南](./9esim使用指南.md)，打算买卡的可以看一下。买了卡还得另外办号码，换个海外手机号也不保证一定能收到验证码。

::: details 原文里的 Telegram 图标和注册准备图

![Telegram 应用图标与界面示例 =1200x630](https://image.ermao.net/images/blog/telegram/image-8.png)

![注册前准备手机和能由自己长期控制的号码 =593x412](https://image.ermao.net/images/blog/telegram/image.png)

:::

<span id="步骤2-注册并登录telegram账号"></span>

打开 Telegram，选择手机号码所属的国家或地区，填上手机号，点箭头继续。

![Telegram 手机号输入页，区号和号码分开填写 =503x1054](https://image.ermao.net/images/blog/telegram/image-1.png)

比如国内的手机号，左边已经选了 `+86`，后面直接填 11 位手机号就行。Telegram 会把两部分拼起来再让你确认一遍，正好看一下有没有多填个 86。

![提交前核对完整手机号 =489x350](https://image.ermao.net/images/blog/telegram/image-2.png)

### 收验证码 {#login-code}

下面这张图里，确认完手机号，Telegram 又要填邮箱。

![客户端提示设置登录邮箱 =492x1045](https://image.ermao.net/images/blog/telegram/image-3.png)

如果应用要求提供邮箱，就填自己平常用的。也有直接让输验证码的，没看到上面这页就略过。

![按界面提示输入收到的验证码 =487x574](https://image.ermao.net/images/blog/telegram/image-4.png)

验证码发到了哪儿，输入框附近会有说明。写着 `SMS` 就看短信，写着 `Email` 就去对应的邮箱看看，收件箱没有再翻一下垃圾邮件。如果提示发到了 `Telegram`，就跟开头说的一样，到已经登录的手机或电脑上，找带认证标记的 Telegram 官方会话。

![确认登录邮箱的验证码 =492x403](https://image.ermao.net/images/blog/telegram/image-5.png)

Telegram 的验证码不一定同时发送到邮箱和手机号。登录邮箱与两步验证的恢复邮箱用途不同，具体可以看[官方的登录说明](https://core.telegram.org/api/auth)。

一直收不到的话，等倒计时结束，看看还有没有别的验证方式，也可以到 [Telegram 官网](https://telegram.org/support)反馈。

验证码只在自己发起登录的官方客户端或网页版里填。客服、群主、机器人找你要，都别给。

<span id="sms-fee"></span>

顺便说一下 `SMS Fee`。有些地区或运营商发送短信的费用比较高，Telegram 官方客户端确实有可能提示要订阅 Premium 才能继续，前面链接的官方文档里有说明。看清楚金额和续费方式再决定，别给私聊里发收款码的人转钱。

### 汉化 Telegram {#能看到聊天列表-就登录成功了}

新注册的账号，这里填个名字就行了，头像以后随时可以换。

![首次注册时填写显示名称 =499x1045](https://image.ermao.net/images/blog/telegram/image-6.png)

进入聊天列表以后，用这台手机打开[简体中文语言包](https://t.me/setlanguage/zh-hans-beta)，在 Telegram 里确认更换语言就行了。汉化用不着再登录，更用不着给谁发验证码。

![在 Telegram 内确认切换为简体中文 =540x437](https://image.ermao.net/images/blog/telegram/image-7.png)

## 换手机和换手机号 {#步骤0-准备工作}

换手机的话，在新手机上用原来的号码登录就行。以前加过群，也有聊天记录，现在却让你重新填名字注册，先退回去看一眼手机号。

要是连手机号也换了，千万别拿新号码重新注册一遍。那样你就有了两个账号，群、联系人、聊天记录全在老账号里。

趁老号码还没注销，打开原来登录着的 Telegram，在 `设置` 里点自己的手机号，选 `更换号码`，按提示验证新号码。手机也要一起换的，在旧手机上把号码改好，再用新号码登录新手机。[Telegram 的换号说明](https://telegram.org/faq#q-i-have-a-new-phone-number-what-do-i-do)

新手机上打开一个以前常看的群，往上翻翻聊天记录，再到设置里看一下现在绑的是哪个号码。还有个例外是[秘密聊天](#_2-秘密聊天-secret-chat)，这些消息不会跟过来，旧手机一退出就丢了。

## 给 Telegram 加个密码 {#步骤3-隐私与安全设置-强烈建议}

打开 `设置` → `隐私与安全`，这里有两个容易弄混的密码。

![Telegram 隐私与安全设置示例 =580x432](https://image.ermao.net/images/blog/telegram/image-9.png)

我建议先开两步验证（Two-Step Verification），给 Telegram 设置一个额外的账号登录密码。以后换设备登录，在输完验证码后如果出现 `Password`，要填的就是这个密码。顺手把恢复邮箱也填好、验证一下，忘记密码时用得上。

本机密码锁（Passcode Lock / App Passcode）就跟手机上的应用锁差不多，只管当前设备，不能替代账号两步验证。手机借给别人又不想让他翻聊天记录，可以把这个也开了。

同一个页面里的 `手机号码` 可以设置哪些人能看到你的号码。对方通讯录里本来就存着你的号码，这里改了当然也不会从人家手机里删掉。

经常收不到短信的，可以趁现在还登着，设个[通行密钥](https://telegram.org/blog/passkeys-and-gift-offers)。以后在支持的设备上能用指纹、面容或者设备密码登录。关联的手机号还是要留着。

<span id="telegram安全使用指南"></span>

如果已经把验证码发给别人了，赶紧用自己还登着的手机到 `设置` → `设备` 里结束陌生的登录会话，检查[两步验证](https://telegram.org/faq#q-how-does-2-step-verification-work)和恢复邮箱。邮箱也单独设个密码，别跟 Telegram 用同一个。自己唯一能用的这台设备先不要退出。

## 用 Telegram 给自己传文件 {#telegram核心功能与使用技巧}

<span id="_4-文件与多媒体传输"></span>

比如写这么一篇教程，手机上截了十来张图，得传到电脑上才能往文章里插。

手机上打开 Telegram 的 `收藏夹`（Saved Messages），跟平时给别人发消息一样，把图片发给自己。电脑上登录同一个账号，打开收藏夹就能下载了。想保留原图，点附件的时候选 `文件` 发送。

<span id="_2-秘密聊天-secret-chat"></span>

普通聊天也一样，手机上发的消息，电脑上能接着聊。如果在对方的资料页点了 `…` → `开始秘密聊天`，单独开的这个端到端加密会话就只在当时聊天的两台设备上有。[退出登录后也恢复不了](https://telegram.org/faq#q-how-do-i-log-out)。

## 群组和频道 {#_1-telegram群组与频道}

假如我想把博客新发的文章同步到电报里，大家订阅了就能看，有个[频道](https://telegram.org/faq_channels)就够了。要是想让大家一起讨论文章里哪一步出了问题，就建个群。

在聊天列表里点写消息的铅笔图标，选 `New Channel` 是建频道，选 `New Group` 是建群。建好后看一下是不是公开的，再发邀请链接。

<span id="_5-telegram日常效率技巧"></span>

找别人的频道，知道用户名的话直接搜用户名。加得多了，可以把这些频道单独放进一个文件夹里，不常看的先存档。

<span id="_3-telegram机器人-bot"></span>

还可以用[快搜机器人](https://t.me/kuai?start=a_O1BY2O)搜，或者到[快搜群](https://t.me/kuaiso12)、[神马搜索群](https://t.me/shmsos)看看，具体用法写在[这篇文章](./tg搜索.md)里。这些都是第三方服务，发给机器人的内容开发者能收到，别把自己的隐私也发过去。想自己做一个机器人的，可以从 [BotFather](https://core.telegram.org/bots/tutorial) 开始。

也可以试试[搜罗（@souluo1bot）](https://t.me/souluo1bot?start=sh_ermao)，交叉搜索公开频道和群组。

## 刚注册就被限制了 {#telegram常见问题-faq}

<span id="刚注册就被限制-怎么申诉"></span>

哪怕你一条消息都没发过，这个号码的上一任使用者也可能用过 Telegram。部分虚拟号码同样可能遇到限制，[官方的说明](https://telegram.org/faq_spam)里专门提到了这两种情况。

可以在 Telegram 里找 [@SpamBot](https://t.me/SpamBot) 看看账号的限制，觉得弄错了就按提示申诉。别给号称能付费解封的人转账或发验证码。

## 关于第三方账号（推广） {#其他账号选择-推广}

我还是建议自己注册。买来的号今天能登，不代表原来的人就登不上了。下面两家我没有验证过交付情况，号码、恢复邮箱和其他设备的登录情况弄不清楚就别买。

<AffiliateLink href="https://tghaogm.com/?ref=ermao">Telegram 账号商品说明（推广）</AffiliateLink> · <a href="https://hxlacc.com/?aff=76RSGSX9" rel="sponsored nofollow noopener" class="hxl-offer-link">查看 Telegram 商品类别（推广）</a>

## 最后 {#最后}

如果你的注册页面跟上面的截图不一样，可以在评论区说一下用的什么手机，填完手机号以后显示的哪句话。也可以[发邮件给我](mailto:admin@ermao.net)。发图之前记得把手机号、邮箱、二维码和验证码都挡住。

*2026 年 12 月 14 日对照 [Telegram 官方 FAQ](https://telegram.org/faq) 和登录文档复核，沿用原文截图，没有重新注册账号。*
