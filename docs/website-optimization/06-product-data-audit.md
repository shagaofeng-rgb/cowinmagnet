# 06　88 个产品的数据和选型

[产品逐项表](product-parameters-missing.csv) · [设备问题](../../data/equipmentQuestions.json) · [工况回答](../../data/equipmentAnswers.json) · [导入模板](../../public/engineering/parameter-template.json)

## 三种典型产品

| 产品 | 模型与报价 | 主要资料 |
|---|---|---|
| [Permanent Overband](http://localhost:8921/en/products/permanent-overband-magnetic-separator) | 原记录把通用产品与 RCYC(D) 预填、不同系列规格混用。取消该页冲突型号预填，仍传产品名、地址与所属分类 | 画出最大料层、槽形、磁面距离和最难回收铁件的位置 |
| [RCDD](http://localhost:8921/en/products/rcdd-type-self-cooling-self-dumping-electromagnetic-iron-remover?section=technical) | 目录系列 RCDD 保留，型号表只呈现可对齐列 | 核实连续通电时长、收铁侧和清扫路径 |
| [DLS](http://localhost:8921/en/products/dls-type-window-metal-detector) | 表单保留 DLS，窗口尺寸和灵敏度需试件与工况资料 | 按实际装载外轮廓、检测金属、位置和剔除方式询价 |

完成样板验证后将共用逻辑覆盖 88 个英文产品。保留 5 个公开目录分类。**67 个有单一系列或型号，3 个为多系列，18 个缺乏可靠型号**。系列名只能帮助选型。湿式滚筒 CTB / CTS / CTN、悬挂永磁 RCYB / RCYP、悬挂电磁 RCDD / RCDC / RCDF 仍需选定具体变型。详情页表单提交时服务器按 slug 再查产品，避免信任手工修改的隐藏字段。

## 规格和审核

原 75 页合计出现 598 次相同参数占位。现用目录型号、能对齐的原始型号表和供应商确认过的资料展示。没有依据的字段转到工况确认区。9 页英文技术区有不必要的中文，现已清除。原始表格仍保留在数据文件中。

`lib/technicalRecords.js` 明确映射 12 组型号表，按列位置过滤不明单位、不可对齐的合并单元格，保留源表以供核对。RCYD、RCDB、RCDA、RCDE、RCDF、RCYP 只使用连续可识别列。其他表也可能排除不清楚的场强、励磁或电源列。页面破折号表示原记录未给值，不代表零。目录表是原始参考，不能替代供应商签章版。磁棒名称不再显示缺少测量条件的磁场范围。

每个设备都有专属的选型问题与对应答复，围绕看图、取样或工况比较。工程中心提供 [现场资料表](../../public/engineering/site-survey.csv) 和 [试验记录表](../../public/engineering/trial-record.csv)。现场照片、设备实际尺寸、操作维护手册和客户案例仅使用已具备发布依据的材料。缺失的文件列入 [待审核清单](16-pending-human-review.md)，暂不逐台生成规格 PDF。

## 后台维护

在“内容与参数审核”按产品名或型号筛选，查看待补字段，导出 CSV。使用 JSON 模板提交批次，单次最多 200 行和 300000 字节，校验产品 slug、语言、字段、值、来源和版本。图纸及图片链接要求 HTTPS。批次先保存为私有审核记录。技术资料发布时保留审核人、版本和依据，审批通过后才进入产品资料流程。导入不会直接覆盖正式参数。
