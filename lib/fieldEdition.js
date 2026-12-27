import { products } from "../data/products.ts";
import december from "../data/decemberEditions.json" with { type: "json" };
import editions from "../data/fieldEditions.json" with { type: "json" };
import { sanitizeArticleContent } from "./articleContent.js";

const photos = new Map(products.map(item=>[item.slug,item.image]));
const guides = {
  overband: "installation and cleaning options",
  recycling: "material recovery checks",
  minerals: "mineral sampling questions",
  engineering: "equipment specification checklist"
};
const claims = /(?:\d[\d.,]*\s*(?:%|°|mm\b|cm\b|kw\b|T\b|m\/s|gauss|t\/h|rpm)|\b(?:CE|ISO|ATEX|HACCP|international standards|patent\w*|certifi\w+|market leader\w*|guarantee\w*|global customers)\b)/i;
const boilerplate = /this article|in this guide|by the end of|when selecting|for (?:more|further) (?:information|details)|(?:contact|visit) us|our (?:team|products|website|range)|\bwe (?:are|have|offer|provide)|Cowin\s?magnet|product page|in conclusion|in summary|in today.s|in the realm|play(?:s)? (?:a |an )?(?:crucial|critical|pivotal|vital|important) role|delve into|look no further|make an informed decision|for your (?:specific )?needs|feel free to|click here|learn more|reach out|optimal performance/i;

// These edits are keyed to the imported revision. A subsequent CMS rewrite,
// changed headline or withdrawn article takes precedence over the local edition.
export function fieldEdition(post) {
  const reviewed = Object.hasOwn(december, post.slug) && december[post.slug];
  const current = reviewed && (post.revision || post.updatedAt) === reviewed.revision && reviewed;
  const e = current ? { ...current, name: products.find(row => row.slug === current.product)?.name } :
    Object.hasOwn(editions, post.slug) && editions[post.slug];
  if (!e?.name || post.status !== "published" || post.title !== e.original) return post;
  if (!current && (!/this article/i.test(post.content) || !Number.isFinite(Date.parse(post.updatedAt)) ||
    Date.parse(post.updatedAt) >= Date.parse("2026-12-17T00:00:00Z"))) return post;
  const parts = sanitizeArticleContent(post.content).split(/\n+/);
  const retained = [];
  let heading = "";
  for(const line of parts.slice(1)) {
    if (/^#{1,6}\s/.test(line)) {
      heading = !boilerplate.test(line) && !claims.test(line) && !/conclusion|call to action|summary|frequently asked|FAQs?|why choose|next steps|contact|^###/.test(line.toLowerCase()) ?
        line.replace(/^#+ /,"## ").replaceAll("**","") : "";
      continue;
    }
    // Preserve the useful process discussion. Unsupported numerical promises
    // stay in the original CMS record and the engineering review list.
    if (/^\s*(?:\||!\[|button:|\*\*[QA]\d*[:.]|[QA]\d*[:.])/i.test(line)) continue;
    const clean=line.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(v=>!claims.test(v)&&!boilerplate.test(v)&&!/\b(?:we|our|us)\b/i.test(v)).join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[[\]]/g,"").replace(/ {2,}/g," ").trim();
    if (clean.length<32 || clean.endsWith("?") || clean.endsWith(":") || retained.includes(clean)) continue;
    if (heading) {retained.push(heading);heading="";}
    retained.push(clean);
  }
  const equipmentName = e.name.includes("Gauss") ? "Neodymium magnetic filter bar" : e.name;
  const equipment = "["+equipmentName+"](/en/products/"+e.product+")";
  const guide = "["+guides[e.topic]+"](/en/engineering#"+e.topic+")";
  const context = {
    overband: "Use the "+equipment+" as a layout reference. Check the "+guide+" against your conveyor drawing.",
    recycling: "For a trial with the "+equipment+", agree on the "+guide+" before preparing a feed sample.",
    minerals: "If you are evaluating the "+equipment+", review the "+guide+" with the laboratory before comparing results.",
    engineering: "Compare the "+equipment+" with the process requirements on your "+guide+"."
  };
  const content = [e.opening, context[e.topic], ...(e.body ?? retained),
    "## Preparing a quotation", "Include your process notes or a drawing link when you [request a quotation for "+equipmentName+"](/en/request-quote?product="+e.product+")."].join("\n\n");
  return {...post, image:photos.get(e.product) || post.image, title:e.title,h1:e.title,seoTitle:e.title,excerpt:e.summary,metaDescription:e.summary,category:"Application notes",content,readingTime:Math.max(1,Math.ceil(content.split(/\s+/).length/210))};
}
