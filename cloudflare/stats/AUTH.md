# 二毛博客统计页登录与切换

登录入口为 `/stats/` 与 `/en/stats/`。静态页面仅显示登录框，访问数据由 `vuepress-stats-worker` 保护。首次登录需同时通过访问密钥和 Cloudflare Turnstile。公开浏览量、点赞、排行和原有管理接口沿用各自的权限。

## Cloudflare 配置

为统计页新建一个托管式 Turnstile 小组件，允许主机 `www.ermao.net` 和 `ermao.net`。在 Workers & Pages → `vuepress-stats-worker` → 设置 → 变量和密钥中设置以下四项。

| 名称 | 类型 | 用途 |
| --- | --- | --- |
| `STATS_LOGIN_KEY` | Secret | 登录时输入的唯一密钥。用密码管理器生成并保管，建议使用 32 字节的随机值转为十六进制。 |
| `STATS_SESSION_SECRET` | Secret | 仅供 Worker 签名，单独生成另一组 32 字节随机值并转为十六进制。用户无需输入。 |
| `STATS_TURNSTILE_SITE_KEY` | 文本变量 | 小组件的公开站点密钥，登录页面用它加载组件。 |
| `STATS_TURNSTILE_SECRET_KEY` | Secret | 同一小组件的验证密钥，供 Worker 向 Siteverify 验证。 |

四个值须独立。签名密钥至少 32 个字符。生产环境不使用测试小组件、广告板密钥或 Cloudflare 账户令牌。密钥不要放进仓库、聊天、网址、构建产物或日志。勿开启记录登录请求正文或 Cookie 的调试规则。

`stats/wrangler.toml` 中的 `STATS_LOGIN_LIMITER` 是原生限速绑定。按来源 IP 在每个 Cloudflare 接入点每 60 秒限制 5 次登录请求。发布前确认本账户中该命名空间未与其他用途共用。配置缺失时私有接口返回 503。无需 D1 迁移。

## 切换顺序

1. 保留原 Cloudflare Access 保护，确认现有访问策略覆盖的域名及路径并记录可恢复的版本。核对上表配置，保留原有变量和绑定。检查缓存规则，确保 `/stats/api*` 不会被公共缓存。使用内容安全策略时，确保脚本和框架允许 `https://challenges.cloudflare.com`。
2. 从 `cloudflare/` 目录执行 `pnpm exec wrangler deploy --config stats/wrangler.toml --strict --dry-run --keep-vars`。核对路由、D1、KV 和限速绑定。获准上线后，先发布统计 Worker，再发布含新登录页的站点。Worker 正式发布用同一命令去掉 `--dry-run`。本次不需要运行数据库部署或回填脚本。
3. 仍在 Access 保护下，用已通过旧 Access 的浏览器访问原网址。缺少统计 Cookie 时，页面只显示登录框，同源页面请求报表返回 401。完成真实人机验证并输入正确密钥后应显示报表。错误密钥、过期人机令牌、错误主机或操作名均不得放行。检查两个语言入口、浏览器重启、退出登录及公开访问计数。
4. 确认新版 Worker 覆盖全部请求后，才移除仅针对这两个域名统计页、两种语言入口及 `/stats/api*` 的旧 Access 要求。保留其他应用和路径的安全策略。如共用一条策略，先拆分保护范围。
5. 用全新浏览器在原网址复验。应直接进入站内登录框，无 Access 跳转，无统计数据。验证成功后才载入报表。检查界面主题与移动端，退出后报表请求须被拒绝。若此时仍有旧 Access 跳转、异常缓存或未登录可读取数据，立即恢复原保护。

**回退时先恢复并验收 Access 覆盖，再回退前端和 Worker。** 旧 Worker 依赖外层 Access，不能在没有保护时启用。

## 会话与密钥轮换

- 前端仅向同源 `POST /stats/api/login` 发送密钥和一次性令牌。Worker 校验 Turnstile 签发结果、当前主机名和操作名 `stats_login`。失败后使用新令牌重试。
- 浏览器只保存带签名的 `__Host-ermao_stats`，带有 Secure、HttpOnly、SameSite=Strict 和 Path=/。Cookie 不含访问密钥。中英文入口在相同主机下共享登录状态，裸域和 www 各自独立。
- 浏览器单次保存期设为 400 天。打开统计页或回到前台时，`GET /stats/api/session` 校验会话，签发满一天再续期。清理 Cookie、隐私窗口结束、浏览器提前清除或长期不访问后需重新登录。右上角退出会清除此浏览器当前主机的 Cookie，同源标签页收到退出通知。
- 更改 `STATS_LOGIN_KEY` 并让新版本覆盖全部流量即可撤销旧登录。每次请求先验签再读取报表。已打开的前台页每分钟复查一次，切回前台也会复查。此机制无法收回浏览器已收到的数据。
- 每次换用全新的值，不要恢复旧组合。若必须恢复旧登录密钥，务必同时更换 `STATS_SESSION_SECRET`，否则旧签名可能再次有效。单独更换签名密钥也可撤销全部会话。退出单台浏览器只清除本机 Cookie，怀疑会话泄露时应执行全局轮换。

## 本地回归

在仓库根目录安装对应依赖后执行以下命令。浏览器脚本使用本地模拟的人机验证和数据，真实小组件仍需部署时在原域名验收。

```sh
node --test scripts/*.test.mjs cloudflare/stats/*.test.mjs
pnpm exec vuepress build docs
node scripts/stats-auth-browser.mjs
node scripts/stats-dashboard-browser.mjs
```

参考 [Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)、[Turnstile 服务端校验](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)、[Workers Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) 和 [Chrome Cookie 保存期限](https://developer.chrome.com/blog/cookie-max-age-expires/)。
