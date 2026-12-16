# 01　全球站改版验收概览

**范围**　COWIN MAGNET 官网，2026-12-16，上海时区。候选分支 `codex/website-optimization-20261216`。尚未推送、发布或提交 Google。公司生产数据未更改。

[查看 19 个场景的截图](index.html) · [本机英文首页](http://localhost:8921/en) · [逐项测试](13-testing-report.md) · [上线说明](14-deployment-guide.md) · [回滚说明](15-rollback-guide.md) · [需要确认的资料](16-pending-human-review.md)

## 从哪里开始

仓库为 `shagaofeng-rgb/cowinmagnet`。执行前核实 GitHub 主分支与 Vercel 生产版本对应 `913750036d7045cfd969d85be3c300e3f306489d`，生产部署 `dpl_6jh2fgJuAxww8S3bZwvHGR97rbrW`。现有本地工作区在旧分支，独立标记和备份后，以远端主分支为起点。原有设计草稿、素材审计和未提交文件保留在原处，未纳入本次提交。

沿用 Next.js App Router、React、TypeScript 与 JavaScript 混合项目、PostgreSQL、现有 CMS 和 Vercel。公开 HTML 与源码同时核对。测试站用公开页面重建 CMS 样本，覆盖 206 条动态记录，另有仓库静态内容。它无法还原线上私有草稿、供应商审批状态和原始附件。预览与生产数据库相互隔离。

## 前后对照

| 范围 | 生产基线 | 预览复核 |
|---|---:|---:|
| 深查地址，含负控、别名和多视图 | 476 | 477 |
| 站点地图内的规范地址 | 231 | 233 |
| 站点地图英文产品 | 88 | 88 |
| 有重复参数占位的产品 | 75 | 0 |
| 英文技术区混入中文的产品 | 9 | 0 |
| 有效分页指向错误地址 | 34 | 0 |
| 行业筛选页未明确排除 | 6 | 0 |
| 新闻 hreflang 错键 | 119 | 0 |
| 服务器端输出错误语言的抽查页 | 18 | 0 |
| 同页重复输出顶层组织实体 | 125 | 0 |
| 英法联系页共享同一标题 | 1 对 | 0 对 |
| 文章开头与摘要重复 | 85 | 0 |
| 可索引博客没有正文链接 | 87 | 0 |

[问题表](seo-errors.csv) 共 **649 条规则命中，涉及 349 个去重路径**。其中 303 条属于技术 SEO 和结构化数据，同一页的不同问题分别计数。另有 84 条产品资料问题及 262 条编辑问题。统计时剔除重复的 `?section=technical` 视图。这里衡量的是预览版修复，无法据此得出 Google 实际收录、排名或询盘变化。

新增的两个站点地图项为 `/en/engineering` 及 `/en/news/steel-clips-bumper-plastic-recycling`。后者是仓库已有文章，线上直接访问可用，本次没有新写或自动发布新闻。上线前复查实际 CMS 与地图缓存。

## 快速验收

手机实验室性能中位数，首页 89 → 97、永磁悬挂 96 → 96、可索引博客 86 → 100、矿业 95 → 96、询价 99 → 99。6 个桌面样本性能中位数均为 100。3 轮测量与并发波动见 [性能原始记录](lighthouse-runs.csv)。

类型检查和生产构建通过，126 项单元测试、64 项表单及权限核对、前台 18 项和后台 7 项冒烟测试通过。部署前优先复核供应商确认、外部服务和专业翻译。现有 3 个原生图片性能警告及历史博客 SEO 未达标，详见 [测试记录](13-testing-report.md)。

## 文件导航

| 任务 | 查看 |
|---|---|
| 视觉、功能、移动体验 | [视觉](02-visual-optimization.md) · [移动](08-mobile-optimization.md) · [性能](09-performance-report.md) |
| 搜索、语言和 AI | [技术 SEO](03-technical-seo-audit.md) · [GEO](04-geo-optimization.md) · [JSON-LD](11-schema-validation.md) · [多语](12-multilingual-audit.md) |
| 产品、内容和转化 | [编辑](05-content-humanization.md) · [产品](06-product-data-audit.md) · [内链](07-internal-link-report.md) · [询盘](10-conversion-optimization.md) |
| 完整记录 | [地址总表](all-urls-audit.csv) · [修改文件](changed-files.txt) · [进度](00-tasks.md) |

执行时采用已安装的 website-final-maintenance、seo-expert、humanizer-zh、b2b-content-marketing、b2b-website-architecture、cro-expert、impeccable、design-taste-frontend、image-optimizer、visual-qa 和 Playwright 工作方法。未找到单独命名的英文 Humanizer、UI UX Pro Max 或 Web Design Guidelines 技能。英文内容按产品逐项编辑，页面用实际浏览器验证。没有调用付费翻译、外部投稿、生产站数据回填或自动发布。
