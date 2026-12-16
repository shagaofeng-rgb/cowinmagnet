# 03　技术 SEO 和可发现性

[地址和元数据](all-urls-audit.csv) · [按问题查看](seo-errors.csv) · [别名和负控](redirect-mapping.csv) · [主题地图](keyword-page-mapping.csv)

## 检查范围

生产检查使用公开 GET，记录跳转前状态、X-Robots-Tag、压缩方式、HTML、正文及链接。476 个地址中 471 个返回 200，3 个为已有 308，2 个为刻意构造的不存在路径。预览版 477 个地址中 472 个返回 200，另 5 个行为相同。XML 和 robots 不适用网页元数据规则。更大范围的站内链接追踪见 [内链报告](07-internal-link-report.md)。

| 问题 | 实施 | 数量 |
|---|---|---:|
| 产品、博客、新闻分页 | 有效页自指，标题和摘要写入页码，保留普通链接 | 25 |
| 分类、项目分页 | 分类有效页 5 个，项目有效页 4 个 | 9 |
| 项目筛选 | 保留访问，设 noindex, follow，指向无筛选入口 | 6 |
| 新闻语言键错误 | 修正 hreflang 中混入 canonical 名称的错误 | 119 |
| 非英文页面初始语言错误 | 按路径生成服务器端 lang 和 dir | 18 |
| 法文联系页 | 使用独立法语标题 | 1 |
| 组织重复输出 | 由公共文档布局统一生成 | 125 |

`/en/blog?page=3` 的 canonical 现在保留页码。前端切换产品标签时，产品本体已包含相同内容，`?section=technical` 等视图归到基础产品网址。询价预填参数归并到询价主页面。搜索、筛选和未审核语言内容保留排除策略。首页、关于页和询价短路径的永久跳转予以保留。没有新增全站通配重定向。

## 搜索引擎边界

站点地图中没有查到 404、跳转、被排除的规范页或后台地址。检查了服务器 HTML 标题、描述、H1、OG、Twitter、canonical、hreflang、文档方向以及 JSON 可解析性。公开的 robots 沿用原策略。普通访问正常无法证明 Googlebot、其他地区的 CDN 以及所有第三方抓取均正常。软 404 只做了内容与状态的初筛，Google 的最终分类仍需 GSC。

原 `vercel.json` 的站点地图维护保留为周一 UTC 02:35，即北京时间 10:35。没有启动原新闻采集，博客重试及询盘通知重试仍沿用项目配置。此次不提交本机地址。上线后确认地图内容，再检查最近任务日志、GSC 地图接收时间、重点 URL 实时检查及索引覆盖分类。

技术依据采用 Google 的[分页说明](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)和[语言版本说明](https://developers.google.com/search/docs/specialty/international/localized-versions)。优先级来自实际页面和业务目标。关键词表没有估计搜索量、难度或排名。
