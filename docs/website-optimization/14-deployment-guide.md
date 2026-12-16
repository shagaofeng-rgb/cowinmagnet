# 14　预览、复核和正式上线

**当前只在本机运行**。[英文首页](http://localhost:8921/en) · [产品页](http://localhost:8921/en/products/permanent-overband-magnetic-separator) · [选型知识库](http://localhost:8921/en/engineering) · [报价](http://localhost:8921/en/request-quote) · [静态对照](index.html)

预览服务关闭后，静态对照仍保留。管理界面由原有认证保护，临时凭证不收入仓库。验收截图无需账号。临时服务读的是公开内容的本地副本，不应对它录入客户资料。

## 1　重建预览

在独立本地副本、Node 24 和 npm 环境执行。确认当前目录没有生产环境文件，也没有继承生产数据库、邮件、Webhook、广告或 Google 凭证。使用批准的脱敏 CMS 数据源，或仅用仓库内置的静态目录。后者不会包含生产动态文章全集。

```sh
git status --short --branch
git switch codex/website-optimization-20261216
node --version
npm ci
npm run typecheck
npm run lint
npm test
npm run build
LOCAL_CMS_PREVIEW=1 npm run start -- -H 127.0.0.1 -p 8921
```

预览端口已被本次会话占用时换用其他端口。当前构建实测使用 `node node_modules/next/dist/bin/next build --webpack`，未改动已入库站点地图日期。完整 npm build 会触发项目原有的 prebuild，请检查日期字段差异。`LOCAL_CMS_PREVIEW` 仅在非 Vercel 且未配数据库的本地文件模式有效，线上不要设置。

## 2　验收命令

另开终端并按真实端口设置。管理员凭证通过临时进程环境或密钥管理器传入 `ADMIN_SMOKE_EMAIL`、`ADMIN_SMOKE_PASSWORD`。不要写进代码、报告或截图。

```sh
export SITE_URL=http://localhost:8921
export MONITOR_SITE_URL=$SITE_URL
export QUALITY_BASE=$SITE_URL
export MONITOR_TEST_FORM_ENABLED=false
npm run verify
npm run monitor:no-email
npm run quality:daily
npm run quality:weekly
npm run quality:monthly
```

项目内的巡检结果写到已忽略的 `reports/quality/`。周检对本机取 4 个并发，对正式域名取 2 个并发，默认访问上限 6000，达到上限会报错。日检对本机发送一个必须被拒绝的空请求，公网只读。周检问题会令进程返回非零。正式站运行前应评估负载，避免在高峰全量抓取。

开发机需要周期运行时，在独立测试目录前台运行 `NODE_ENV=development QUALITY_BASE=http://localhost:8921 npm run quality:watch`。按北京时间当天首次运行日检，周一加周检，每月 1 日加月检。进程关闭即停止。同一天重启可能重新检查，报告按日期覆盖。只有单独指定 `LOCAL_MANUAL_NEWS=1` 且没有数据库与云环境时，才处理带手工排期并通过检查的本地新闻草稿。没有注册生产发布任务、新闻采集或后台常驻服务。

月检可通过 `QUALITY_METRICS` 指向不含客户身份的汇总 JSON。`queries` 每行使用 query、url、impressions、previousImpressions、clicks、previousClicks、indexed。`totals` 使用 sessions、inquiries、aiVisits、aiQualified。`answers` 每行给出 question、date、platform、mentioned、cited、url。`competitors` 使用 url、previousDigest 和 digest。未配置时只输出题库与缺失状态。无人值守搜集外部数据需另行确认 API 和权限。

实验室性能测试应在单独的临时工具目录安装 lighthouse@13.8.0 和 chrome-launcher，复制 `scripts/quality/lighthouse.mjs` 到该目录，再运行 `node lighthouse.mjs http://127.0.0.1:8921 新报告.json`。脚本仅接受本机及新文件。`CHROME_PATH` 可指定 Chrome 可执行文件。数据库验证可在临时目录安装 @electric-sql/pglite，从仓库运行 `QUALITY_DEPS=/绝对路径/临时目录 node scripts/quality/inquiry-database.mjs`。不会改项目依赖。

## 3　获得正式授权后执行

1. 确认 GitHub 仓库 `shagaofeng-rgb/cowinmagnet`、Vercel 关联项目、生产别名、数据库环境与原部署 ID。记录上线时的最新生产提交及可回退部署。检查远端新增稿件，不强制覆盖分支。
2. 导出当时的正式 CMS 及审核资料备份，并记录数据库恢复点。用隔离副本复核 87 篇文章原始格式、18 个无确定型号产品和 3 个多系列条目。审核高风险表述和外部图片授权。处理 [待复核清单](16-pending-human-review.md)。
3. 推送候选分支 `git push -u origin codex/website-optimization-20261216`。创建草稿 PR 到 main，先确认 Preview 不持有生产收件通知、生产写入库或外发任务凭证。构建后用实际预览 URL 验收核心路径。重核预览的 robots 限制与正式部署的预期差异。
4. 在可控收件路径验证表单入库、通知、失败重试、用户授权和统计排除，确认测试标识及清理。必要时检查无缓存地区、实体手机和不同浏览器。重复测试须保证存储去重。
5. 确认批准后通过项目既有 GitHub → Vercel 工作流合并发布。若已自动触发生产构建，不重复创建生产部署。确认发布提交、状态、www 与裸域、HTTPS、图片、管理登录和回退版本。
6. 核对 `https://www.cowinmagnet.com/en` 和主要产品、站点地图、robots、文章、表单入口及 404 负控。留存生产 smoke 与运行日志。再在 GSC 根据正式 sitemap 状态决定提交，核对 Google 返回、最近读取日期和 URL 检查。不要把接收成功写成收录成功。
7. 对比相同长度的完整周期，分国家和语言查看非品牌曝光、点击、产品落地、有效询价及报价，记录异常和内容迭代。当前报告没有包含上线效果。
