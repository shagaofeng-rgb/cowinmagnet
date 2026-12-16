# 09　网站性能对照

[每一轮的完整记录](lighthouse-runs.csv) · [中位数表](lighthouse-medians.csv)

Chrome 与 Lighthouse 13.8.0，本机 Next.js 生产构建，关闭站外广告和跟踪请求，移动端模拟限速、桌面配置。选取 6 个页面，含一篇原本已排除的旧博客和一篇可索引的公开博客，按页面与设备各运行三次，独立计算每项中位数。测试结果用于比较本地实现。线上地区、CDN 缓存、设备和实际访问者会产生不同的数值。

## 手机

|页面|性能|LCP 秒|CLS|TBT 毫秒|无障碍 / 最佳实践 / SEO（后）|
|---|---:|---:|---:|---:|---:|
|[首页](http://localhost:8921/en)|89 → 97|1.59 → 1.46|0.001 → 0.001|434 → 185|100 / 100 / 100|
|[永磁悬挂产品](http://localhost:8921/en/products/permanent-overband-magnetic-separator)|96 → 96|2.62 → 2.14|0.000 → 0.000|84 → 160|100 / 100 / 100|
|[旧博客（noindex）](http://localhost:8921/en/blog/how-to-choose-overband-magnetic-separator)|92 → 99|3.17 → 1.22|0.001 → 0.001|72 → 103|100 / 100 / 69|
|[矿业方案](http://localhost:8921/en/industries/mining)|95 → 96|2.63 → 2.12|0.001 → 0.001|130 → 181|100 / 100 / 100|
|[询价](http://localhost:8921/en/request-quote)|99 → 99|1.06 → 1.06|0.000 → 0.000|70 → 92|100 / 100 / 100|
|[可索引博客](http://localhost:8921/en/blog/cross-belt-magnetic-separator-selection-and-installation-guidelines-for-optimal-performanc)|86 → 100|2.55 → 1.38|0.042 → 0.021|380 → 83|100 / 100 / 100|

## 桌面

|页面|性能|LCP 秒|CLS|TBT 毫秒|无障碍 / 最佳实践 / SEO（后）|
|---|---:|---:|---:|---:|---:|
|[首页](http://localhost:8921/en)|100 → 100|0.44 → 0.42|0.029 → 0.007|0 → 2|100 / 100 / 100|
|[永磁悬挂产品](http://localhost:8921/en/products/permanent-overband-magnetic-separator)|100 → 100|0.48 → 0.61|0.001 → 0.001|2 → 26|100 / 100 / 100|
|[旧博客（noindex）](http://localhost:8921/en/blog/how-to-choose-overband-magnetic-separator)|100 → 100|0.31 → 0.31|0.024 → 0.024|8 → 0|100 / 100 / 69|
|[矿业方案](http://localhost:8921/en/industries/mining)|100 → 100|0.58 → 0.52|0.000 → 0.001|2 → 24|100 / 100 / 100|
|[询价](http://localhost:8921/en/request-quote)|100 → 100|0.63 → 0.26|0.000 → 0.000|0 → 0|100 / 100 / 100|
|[可索引博客](http://localhost:8921/en/blog/cross-belt-magnetic-separator-selection-and-installation-guidelines-for-optimal-performanc)|100 → 100|0.32 → 0.36|0.001 → 0.012|2 → 6|100 / 100 / 100|


## 如何看波动

- 生产基线代码在本机运行，取 perf-before 和 eligible-before。最终手机对照统一取最后一次无构建和批量扫描并行的 serial-perf。桌面取 release-perf，最新修改的产品、可索引博客改用最终版本 focus-perf。两类各保留 3 个有效样本，未按得分挑选轮次。
- 额外保留初版 perf-after、发布候选 release-perf、矿山中断补测 mining-perf，以及追加内容后的 focus-perf。并发压测、构建和浏览器争用时可见较大波动。产品手机 focus-perf 分数为 64、78、98，首轮总阻塞时间约 1502 ms。正式部署前仍应关注低端设备主线程和冷缓存。
- 最终顺序测量中，产品手机第三次 LCP 为 2.56 秒，单次略高于 2.5 秒目标。历史博客的 SEO 得分为 69，主要原因是主动 noindex。未为了跑分取消内容审核要求。个别页面测量有轻微回退，详情见表。
- 已处理响应图片边界、移动表格、字号与换行、重复浮层、首页图片描述、语言切换可访问名称、行业页标题层级和站外搜索缩图回退。复用原有图片格式、懒加载、路由拆分和资源缓存。未更改生产 CDN 和数据库容量配置。
- 这里的 TBT 是实验室主线程阻塞指标。没有取得真实访客的 INP，也没有取得 Search Console 核心网页指标或真实用户百分位数据。上线后单独核对 PageSpeed、CrUX 和不同地区的图片首访问。
