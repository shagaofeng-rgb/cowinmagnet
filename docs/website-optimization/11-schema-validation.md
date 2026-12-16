# 11　结构化数据

最终候选版按服务器响应提取 JSON-LD，解析脚本并核对类型、重复实体、链接及产品问答。覆盖地图中的 233 个页面。访问预览时仍使用正式域名作为规范地址。

| 顶层类型 | 脚本数 | 验证内容 |
|---|---:|---|
| Organization | 233 | 每页一个统一组织标识。销售联系方式嵌入 ContactPoint |
| WebSite | 6 | 对应各语言入口 |
| BreadcrumbList | 114 | 实际层级页面 |
| ItemPage | 91 | 88 个英文详情和 3 个西语产品 |
| FAQPage | 104 | 产品与已有问答模块 |
| Article | 87 | 可索引博客 |
| NewsArticle | 17 | 可索引新闻 |
| CollectionPage | 5 | 产品分类 |
| WebPage | 1 | 工程指南 |

清理 125 个重复组织输出，包含 119 个新闻 URL 和 6 个公司介绍 URL。已对 88 个英文产品首条 FAQ 的问题和回答进行三方核对，分别为站内数据、访客可展开的正文、JSON-LD。见 [逐产品检查](equipment-faq-check.csv)。JSON 可解析与业务上已经获得工程批准是两件不同的事。

当前采用询价模式。没有依据填写公开销售价格、库存、评分或评论，沿用 ItemPage，避免不完整的交易声明。未借用其他型号的价格和评论。没有针对未发布地址运行 Google Rich Results Test 或外部 Schema 验证服务。上线前在允许访问的预览环境复核，公开后用 Google 和 GSC 查看实际识别状态。依据见 [Google 商品摘要要求](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)。
