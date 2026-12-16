# 02　视觉、排版和交互

[打开可切换的前后对照](index.html)　[移动端验收](08-mobile-optimization.md)

沿用品牌蓝色悬挂设备、暗色背景和已有插图。首屏先解释适用物料，再提供“选设备”和“询价”两个入口。工况表把目标分为除铁、探测金属、回收有色金属、矿物分选和需要协助，交给询价页时保留业务字段。动效沿用已有硬件加速方案，增加阅读进度、交互状态和减少运动偏好处理。视频、询价和页脚保留直接展示方式。没有新造工厂实拍、客户项目或资质图片。

## 应当重点查看的页面

| 页面 | 观察重点 | 修改前 | 修改后 |
|---|---|---|---|
| 首页 1440 | 设备、主标题、双入口 | [原图](screens/before/home-1440.jpg) | [新图](screens/after/home-1440.jpg) |
| 首页 390 | 设备主体、悬浮联系与按钮 | [原图](screens/before/home-390.jpg) | [新图](screens/after/home-390.jpg) |
| 产品分类 | 目录分组与卡片 | [原图](screens/before/category-1440.jpg) | [新图](screens/after/category-1440.jpg) |
| 产品详情 | 名称、适用工况、询价 | [原图](screens/before/product-1440.jpg) | [新图](screens/after/product-1440.jpg) |
| RCDD 技术资料 | 小屏型号卡片 | [原图](screens/before/rcdd-390.jpg) | [新图](screens/after/rcdd-390.jpg) |
| 矿山行业 | 原料和分选工序 | [原图](screens/before/industry-1440.jpg) | [新图](screens/after/industry-1440.jpg) |
| 博客列表 | 图文分栏，1280 px | [原图](screens/before/blog-1280.jpg) | [新图](screens/after/blog-1280.jpg) |
| 博客正文 | 标题、摘要、设备图 | [原图](screens/before/article-390.jpg) | [新图](screens/after/article-390.jpg) |
| 资讯 | 日期、面包屑及可读性 | [原图](screens/before/news-1440.jpg) | [新图](screens/after/news-1440.jpg) |
| 关于我们 | 公司信息和联系入口 | [原图](screens/before/about-1440.jpg) | [新图](screens/after/about-1440.jpg) |
| 报价表单 | 联系方式与提交要求 | [原图](screens/before/quote-390.jpg) | [新图](screens/after/quote-390.jpg) |
| 管理后台 | 本机登录后的页面 | [原图](screens/before/admin-1440.jpg) | [新图](screens/after/admin-1440.jpg) |
| 内容与参数审核 | 新增页面 | — | [新图](screens/after/quality-1440.jpg) |
| 选型知识中心 | 新增页面 | — | [新图](screens/after/knowledge-1440.jpg) |

博客首图问题在 768、820、1024、1280、1440 像素下均可复现，1280 像素实测横向重叠 101 像素。修正栏宽、缩图边界和文字换行后复测为 0。截图是指定视口的可见部分。技术资料截图已滚动到表格处。

页面保持统一导航与联系组件。菜单中的装饰缩图由旁边的文字说明，设备和行业图采用本地化替代文字。搜索页原来依赖外部存储的一张缩略图返回 400，已为旧文搜索卡片增加站内图片回退。外链原图和第三方授权不在此次替换范围。
