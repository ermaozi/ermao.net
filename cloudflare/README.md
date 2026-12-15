# ermao.net Cloudflare 后端

本站 Cloudflare Worker、Wrangler 配置和 D1 SQL 的统一维护目录。这里不保存 Token 或 Worker Secret。

| 目录 | Worker | 入口 | 绑定与 Secret |
| --- | --- | --- | --- |
| `stats/` | `vuepress-stats-worker` | `/api/stats*`、`/stats/api*` | D1 `VIEWS_DB`、KV `VIEWS_KV`、Secret `LIKE_ID_SECRET`、[统计登录配置](stats/AUTH.md) |
| `ad-board/` | `ad-board` | `/api/board/*` | D1 `DB`、Secret `VISITOR_HASH_SECRET`、`TURNSTILE_SECRET` |
| `claude-env-check/` | `claude-env-check` | `/api/claude-env-check` | 可选 Secret `PROXYCHECK_API_KEY` |

三个 Worker 共用账号 `b0021b5742f923f992a9e15ad797de45`；统计与广告牌共用 D1 `ermao_net`（`54251901-dd08-4a02-a577-a4d96215843d`）。统计 Worker 另绑定 KV `85cccaee38234c2db6cab0dec578f0f2`，每天 UTC 01:15 聚合前一天数据。

## 首次准备

```bash
cd cloudflare
cp .cloudflare.env.example .cloudflare.env
chmod 600 .cloudflare.env
# 编辑 .cloudflare.env，填入 CLOUDFLARE_API_TOKEN
pnpm install --frozen-lockfile
```

Token 文件已加入 `.gitignore`。所有 Secret 的值只能在 Cloudflare 中设置/更新，无法导出，也不会出现在本目录。首次新建 Worker 时分别设置：

```bash
set -a; source .cloudflare.env; set +a
pnpm exec wrangler secret put LIKE_ID_SECRET --config stats/wrangler.toml
pnpm exec wrangler secret put VISITOR_HASH_SECRET --config ad-board/wrangler.toml
pnpm exec wrangler secret put TURNSTILE_SECRET --config ad-board/wrangler.toml
pnpm exec wrangler secret put PROXYCHECK_API_KEY --config claude-env-check/wrangler.toml
```

`LIKE_ID_SECRET`、`VISITOR_HASH_SECRET` 至少使用 32 个随机字符。`PROXYCHECK_API_KEY` 是可选项；未设置时环境检测仍返回 Cloudflare 原生网络信息。

## 部署

```bash
./deploy.sh stats
./deploy.sh ad-board
./deploy.sh claude-env-check
# 或依次部署全部
./deploy.sh all
```

脚本先检查 Token、执行严格 dry-run，再应用幂等 D1 SQL 并部署。统计后端只有在最近 366 个已完成 UTC 日的聚合数据不完整时，才扫描原始 `views` 回填。

公开统计接口继续使用 `/api/stats`：访问写入为 `POST /api/stats`，热门、互动和点赞分别位于 `/api/stats/popular`、`/api/stats/engagement`、`/api/stats/likes`。旧公开 `GET /api/stats` 已关闭。私有报表 `GET /stats/api` 由 Worker 校验签名 Cookie。中英文统计页共用密钥与 Turnstile 登录。首次切换请遵循[统计页登录与切换](stats/AUTH.md)，完成新鉴权验收后再移除统计路径的旧 Access 要求。

四个 Zone Route 已写入 `stats/wrangler.toml`，运行 `./deploy.sh stats` 即可应用。确认网站已发布且同源接口正常后，再从 Cloudflare 删除 `views.ermao.net` Custom Domain。

## 文件职责

- `*/worker.js`：Worker 源码。
- `*/wrangler.toml`：Worker 名称、兼容日期和非敏感绑定。
- `stats/schema.sql`：访问统计、日聚合和文章点赞表结构。
- `stats/backfill_daily_stats.sql`：最近 366 个已完成 UTC 日的条件回填。
- `ad-board/schema.sql`：广告牌四张表及索引。
- `stats/rankings.test.mjs`：热门与点赞排行回归测试。

R2 图片上传仍属于站点内容工具，保留在 `scripts/upload_r2.ts` 与 `scripts/lib/r2Uploader.ts`，不与 Worker 部署混在一起。

## 安全发布与验收

- Pages 仅在生产源站及新资源验收通过后，对普通 URL 审计发现的旧版 HTML 做精确清除。自动清除读取 GitHub Actions 的 `CF_PAGES_PURGE_ZONE_ID` 变量和 `CF_PAGES_PURGE_TOKEN` Secret（只授予本域 Cache Purge）；不设则仅报告滞后，不清任何资源。
- 热门榜先单独应用 `stats/popular-hourly.sql`，保留现有读路径，设置 Worker 变量 `POPULAR_HOUR_MODE=shadow`。等待覆盖完整的 24 小时窗口后，查看 `popular_hourly_shadow_match`、`popular_hourly_shadow_mismatch` 和 D1 Insights。确认为一致后才设为 `serve`。回退时删掉该变量或切回 `shadow`；不动原始访问表。如需要手动回改最近三天访问记录的路径/时间或删除访问，先切回原读路径并重新建立覆盖。
- 手工统计归档走 `POST /api/stats/consolidate?date=YYYY-MM-DD`，只认 Authorization Bearer 请求头；原计划任务无需改动。不在日志、链接或命令历史里存放密钥。
- 访问去重只保存每日带密钥的标识，不再写入原始 IP。旧记录不因部署被删除。

### 简版访问报表

- `GET /stats/api?view=dashboard&period=7d` 使用北京时间的 7 个已完成自然日；老调用不加 `view`，保留原口径。简版的自选日期使用 `from`、`through`（含结束日），不跨入今天。
- 报表先对趋势合计与总数，不一致返回 503，不显示假零。每日归档、采集、公开热门和点赞的口径不改。长区间继续用 UTC 日聚合，只对每个北京时间趋势桶的边界或缺失聚合的日子读取原始计数。
- 先上线 Worker，再验收已登录的同源 API、两天区间、7 天对比及来源总和；未登录的中英文页面和 API 必须保持登录保护。然后发布 Pages。单独更新 Pages 时旧 Worker 仍会进入旧版报表，不会把 UTC 数据误标为北京时间。
- 这项改动不需要 D1 迁移。用原有 Worker 授权运行 Wrangler 严格 dry-run 后，仅部署 stats Worker 并保留 Worker 变量（`--keep-vars`），不要用 Pages 缓存清理令牌替代部署授权。若回退到依赖外层 Access 的版本，务必先恢复并验证原 Access 保护，再回退代码。
