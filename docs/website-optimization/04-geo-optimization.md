# 04　生成式搜索与工程问答

[本机工程指南](http://localhost:8921/en/engineering) · [查询登记表](geo-query-monitoring.csv) · [普通搜索返回链接](organic-search-sample.csv)

工程指南包含 5 组 25 个工况问答。每个专题给出对应的设备、应用场景和相关链接，设备对照工具只比较用途和所需输入。新增工况采集表、测试记录模板、术语解释、产品选型问答。没有使用未经证实的计算公式或承诺回收率。

| 专题 | 示例问题 | 页面锚点 |
|---|---|---|
| 悬挂除铁 | 纵向和横向安装如何影响排铁路径 | [输送机](http://localhost:8921/en/engineering#overband) |
| 金属检测 | 实际通过窗口怎样测量 | [检测](http://localhost:8921/en/engineering#detection) |
| 回收分选 | 铝回收试验应如何分级取样 | [回收](http://localhost:8921/en/engineering#recycling) |
| 矿物处理 | 浆料流量与干固体处理量有何不同 | [矿物](http://localhost:8921/en/engineering#minerals) |
| 工程应用 | 报价前要提交哪些图纸和现场条件 | [工程](http://localhost:8921/en/engineering#engineering) |

## 可复核的测量

已逐一用公开网页检索运行附件的 15 个英文问题，合计留存 300 条返回链接。这个样本里没有匹配官网域名的链接，地区无法限定。不得据此推断官网没有自然流量，或推断 AI 平台引用率为 0。没有可独立复核的生成式平台回答，登记表按 15 题和 7 个平台预留 105 行，地区、测试日期、提及、引用、竞品和回答证据留空。

后续同一语言、地区和平台分别保存原回答、链接和时间。品牌提及率以能判断是否提到品牌的回答为分母。官网引用率以可核实引用的回答为分母。页面引用按具体 URL 计数。访问量来自站内归因，AI 有效询盘由来源和后台实际跟进状态共同确认。访问、提及、引用和询盘四类结果分别记账。

## 抓取及品牌

公开 robots 保留 Googlebot、OAI-SearchBot、Claude-SearchBot、PerplexityBot 等规则，以及 GPTBot、Google-Extended 等其他用途的原有授权。未变更训练权限。后台、任务和分析接口继续限制访问。检查了公开 robots 与页面返回，未审计生产防火墙内部规则或伪装爬虫访问。

组织名称、法定名称、Logo、官网、电话、地图及销售邮箱复用 `data/site.ts`。现有公司资料仍需企业复核，没有新加未经证明的制造身份、资质或客户案例。根据 Google 的 [AI 搜索功能说明](https://developers.google.com/search/docs/appearance/ai-features)，页面结构改进与实际引用结果分开验收。
