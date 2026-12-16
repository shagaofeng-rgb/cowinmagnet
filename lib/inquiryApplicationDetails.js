const applicationFields = [
  ["attachmentNote", "Drawing or photo link", "图纸或照片链接"],
  ["contactChannel", "Contact method", "联系方式"],
  ["productUrl", "Product URL", "产品网址"],
  ["productCategory", "Product category", "产品分类"],
  ["capacity", "Processing capacity", "处理量"],
  ["projectStage", "Project stage", "项目阶段"],
  ["deviceType", "Device", "设备"],
  ["beltSpeed", "Belt speed", "皮带速度"],
  ["installationHeight", "Installation height", "安装高度"],
  ["slurryFlow", "Slurry flow", "矿浆流量"],
  ["solidsContent", "Solids content by weight", "固体质量分数"],
  ["particleSize", "Feed particle size", "入料粒度"],
  ["drumSpeed", "Current drum speed", "现有滚筒转速"]
];

export function inquiryApplicationDetails(payload, locale = "en") {
  return applicationFields.flatMap(([key, english, chinese]) => {
    const value = payload[key];
    return typeof value === "string" && value.trim() ? [[locale === "zh" ? chinese : english, value.trim()]] : [];
  });
}
