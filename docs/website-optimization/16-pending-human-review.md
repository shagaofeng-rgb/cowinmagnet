# 16　待确认资料与上线判断

**建议先完成受控预览验收，再决定生产发布。** 已完成的本地修复可以独立审阅。以下事项仍缺正式资料、外部权限或真实环境证据。

| 事项 | 还需要什么 | 当前处理 |
|---|---|---|
| 18 个无明确型号、3 个多系列产品 | 对应产品、型号后缀、制造商选型表、图纸号及版本 | [表格按“处理”筛选](product-parameters-missing.csv)，未知值留空 |
| 现场参数 | 额定范围、测量点、单位、试样、工况、检测依据、责任工程师 | 仅显示现有可对齐信息，审核前不发布缺失值 |
| 形象及合规 | 公司法定信息、服务区域、社交主页、授权照片、项目证明、证书和适用型号 | 沿用现有记录，不新增未经证实的承诺 |
| 文章依据 | 高风险 20 篇对应的旧稿、来源、试验记录和审核意见，旧新闻真实出处 | [逐篇筛选 D 和 C](article-quality-audit.csv)。旧新闻保留状态 |
| 内容差异 | 相关产品配置区别、已审核图纸与实际场景、各系列的技术限制 | 88 组问答已写入。仍有共用系列段落，需按图纸补齐 |
| 翻译 | 五种非英文长文和技术术语的母语复核 | 保留未审核页面的索引限制 |
| 真实 CMS 与后台 | 脱敏数据副本、实际管理员权限、企业批准的审核流程 | 批次与重定向先入草稿。尚未在真实 Neon 完成端到端回归 |
| 邮件及营销 | 受控收件测试、通知重试日志、地区同意政策及实际 GA4/Meta 事件校验 | 前端到本地后台已验证，未向真实收件人发送 |
| 搜索与 GEO | GSC、GA4 的按国家语言窗口导出或只读访问，实际 AI 回答和引用证据 | 无数据的字段留空。未提交 Google、未购买服务 |
| 生产运维 | CDN 冷缓存、多地区访问、真实设备、线上 robots、防火墙、生产部署与回滚点 | 本次只改本地分支。无线上验收结论 |

## 优先处理型号

通用永磁悬挂产品曾显示不可靠的 RCYC(D) 预填。该通用页现在仅带产品名，独立 RCYD 页仍带 RCYD。以下是需要明确型号的 18 个目录标识，可直接按 slug 对照资料。

```text
belt-high-gradient-magnetic-separator
disc-magnetic-separator-for-tailing
dry-drum-magnetic-separator
drum-magnet
eccentric-eddy-current-separator
electromagnet-separator
magnetic-head-pulley
permanent-overband-magnetic-separator
stainless-steel-separation-conveyor
drawer-magnet
hump-magnet
magnetic-grid
magnetic-rod
magnetic-trap
rotary-pipe-magnet
permanent-filter-bar-magnetic-neodymium-rod
high-frequency-screen
round-electromagnetic-lifting-magnet
```

资料不足时仍可按品名和工况接受咨询。不要为了缩小清单把同系列其他型号自动套到这些产品。
