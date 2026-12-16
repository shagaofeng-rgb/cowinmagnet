const tokens = value => new Set(String(value).toLowerCase().match(/[a-z0-9]{4,}/g) || []);
function shared(a,b) {
  return [...a].filter(x=>b.has(x)).length / Math.max(1, a.size+b.size-[...a].filter(x=>b.has(x)).length);
}

export function editorialReview(post, peers = []) {
  const title = String(post.title || "");
  const content = String(post.content || "").trim() || JSON.stringify(post.sections || []);
  const text = content.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
  const issues = [], blocking = [];
  const claimsText = [title, post.seoTitle, post.h1, post.excerpt, post.seoDescription, post.metaDescription, text].filter(Boolean).join(" ");
  const lead = String(post.excerpt || "").trim();
  if (lead && text.startsWith(lead.slice(0,60))) issues.push("摘要与开篇重复，改写采购场景");
  if (/^when selecting|this article|in today's|plays a crucial role|in conclusion|delve into/i.test(text)) issues.push("替换通用套话，先回答选型问题");
  if (/\bCowinmagnet\b/i.test(title+" "+text)) issues.push("品牌统一为 COWIN MAGNET");
  if (!(post.seoTitle || title) || !(post.metaDescription || post.seoDescription || lead)) issues.push("补齐标题和摘要");
  const words = tokens(title);
  if (words.size && ![...words].some(w=>text.toLowerCase().includes(w))) issues.push("核对标题和正文主题");
  if (/(.{5,40})\s+\1\s+\1/i.test(text)) issues.push("检查关键词重复");
  if ((post.image || post.coverImage) && !post.coverAlt) issues.push("核对图片与设备并添加替代文字");
  if (post.coverAlt && words.size && ![...words].some(w=>post.coverAlt.toLowerCase().includes(w))) issues.push("核对图文是否相符");
  if (!/\]\(\/(?:en|fr|es|ar|pt|ru)\/|href=["']\/(?:en|fr|es|ar|pt|ru)\//.test(content)) issues.push("补充与工况相关的产品或指南链接");
  if (/\]\((?:javascript:|data:|\/\/|\/admin|\/api)/i.test(content)) blocking.push("链接目标无效或不公开");
  if (/(?:\d+(?:\.\d+)?\s*%\s*\+?.{0,36}(?:recovery|efficien|removal|purity)|(?:recovery|efficien\w*|removal|purity).{0,36}\d+(?:\.\d+)?\s*%|(?:ISO(?:\s*\d+)?|CE|ATEX)\s*(?:approved|certif\w+|mark\w*)|certified (?:to |by )?(?:ISO|CE)|market leader|guaranteed (?:result|performance)|patented technology|international standards|global customers|\d+ years of experience)/i.test(claimsText)) blocking.push("核对报告、型号、样品、工况及资质适用范围");
  if (/\d\s*(?:gauss|mT\b|kW\b|mm\b|m\/s)/i.test(text) && !post.source && !post.sources?.length) issues.push("标明参数单位、测量位置与来源");
  const similar = peers.find(p => p.slug!==post.slug && shared(words,tokens(p.title))>.75);
  if (similar) issues.push("对比相近标题 "+similar.slug);
  return {blocking,issues:[...blocking,...issues],related:/eddy|aluminium|recycl/i.test(title)?"recycling":/mineral|ore|wet drum/i.test(title)?"minerals":/detect/i.test(title)?"detection":/overband|conveyor/i.test(title)?"overband":"engineering"};
}
export function asCsv(rows) {
  return "\ufeff"+rows.map(row=>row.map(v=>{
    const raw = String(v ?? "").replace(/\r?\n/g," ");
    return '"'+(/^\s*[=+\-@]/.test(raw)?"'":"")+raw.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n");
}
export function checkImport(items, allowed) {
  if(!Array.isArray(items) || !items.length || items.length>200) throw new Error("invalid batch size");
  return items.map(row => {
    if (!allowed.has(row?.slug) || !["en","fr","es","ru","ar","pt"].includes(row.locale)) throw new Error("invalid identity");
    const clean = {slug:row.slug, locale:row.locale};
    for(const k of ["field","value","unit","source","version","drawing","image","reviewer"]) {
      const value = String(row[k]??"").trim();
      if ((["field","value","source","version"].includes(k)&&!value)||value.length>500) throw new Error("invalid field");
      if (["drawing","image"].includes(k)&&value&&!/^https:\/\/[^\s]+$/.test(value)) throw new Error("invalid asset address");
      clean[k]=value;
    }
    return clean;
  });
}
