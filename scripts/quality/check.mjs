import fs from "node:fs/promises";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {setTimeout as sleep} from "node:timers/promises";
import {releaseLocalDrafts} from "./scheduled-news.mjs";
import questions from "../../data/geoQueries.json" with {type:"json"};

const {parse} = createRequire(import.meta.url)("next/dist/compiled/node-html-parser");
const origin = new URL(process.env.QUALITY_BASE || "http://localhost:3000");
const official = "https://www.cowinmagnet.com";
const local = ["localhost","127.0.0.1","[::1]"].includes(origin.hostname);
const command = process.argv[2];
if (!["daily","weekly","monthly","watch"].includes(command) || (!local && origin.origin!==official) ||
    (command==="watch" && (!local || process.env.NODE_ENV!=="development"))) {
  throw Error("Use daily, weekly or monthly against localhost or the canonical website. Watch requires a local development server.");
}
const dir = "reports/quality";
await fs.mkdir(dir,{recursive:true});
const digest = s=>createHash("sha256").update(s).digest("hex");
const save=(name,data)=>fs.writeFile(dir+"/"+name+".json",JSON.stringify(data,null,2));
const date=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const pathOf=(input,from="/")=>{
  try {
    const x=new URL(input,new URL(from,origin));
    if (![official,origin.origin].includes(x.origin) || /^\/(?:admin|api|_next\/data)(\/|$)/.test(x.pathname)) return "";
    return x.pathname+x.search;
  } catch { return ""; }
};
async function request(path,options={}) {
  const u = new URL(path,origin);
  if (u.origin!==origin.origin) throw Error("Offsite URL");
  return fetch(u,{redirect:"manual",signal:AbortSignal.timeout(18000),headers:{"user-agent":"CowinWebsiteAudit/1.0"},...options});
}
async function sitemap(p="/sitemap.xml",seen=new Set()){
  if(!p || seen.has(p))return [];
  seen.add(p);
  const r=await request(p);
  if(!r.ok) throw Error("Sitemap "+p+" "+r.status);
  const xml=await r.text();
  const paths=Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g),m=>pathOf(m[1].replaceAll("&amp;","&"))).filter(Boolean);
  if (!/<sitemapindex/i.test(xml))return paths;
  const out=[];
  for(const path of paths)out.push(...await sitemap(path,seen));
  return out;
}
async function probe(mode) {
  const weekly=mode==="weekly", errors=[], pages={}, assets=new Set(), inbound=new Set();
  const report=(url,reason)=>errors.push({url,reason});
  const robots=await request("/robots.txt");
  if(!robots.ok || !/Sitemap:/i.test(await robots.text()))report("/robots.txt","robots");
  const map=new Set(await sitemap());
  if(!map.size)report("/sitemap.xml","empty");
  const queue=new Set(["/en","/en/products","/en/blog","/en/news","/en/request-quote","/en/contact","/en/industries/mining","/en/products/permanent-overband-magnetic-separator","/en/engineering"]);
  const core=new Set(queue);
  if(weekly) for(const p of map) queue.add(p);
  const visited=new Set(), limit=Number(process.env.QUALITY_LIMIT||6000);
  async function check(p){
    const start = Date.now();
    const row=pages[p]={issues:[],sitemap:map.has(p)};
    const flag=(condition,reason)=>{if(condition){row.issues.push(reason);report(p,reason);}};
    try{
      const r=await request(p);
      row.status=r.status;
      if(r.status>=300 && r.status<400){
        row.redirect=pathOf(r.headers.get("location"),p);
        flag(row.sitemap || !row.redirect,"redirect");
        if(row.redirect)queue.add(row.redirect);
        return;
      }
      if(!r.ok){flag(true,"http-"+r.status);return;}
      if(!r.headers.get("content-type")?.includes("text/html")){await r.body?.cancel();return;}
      const raw=await r.text();
      row.bytes=Buffer.byteLength(raw);
      const doc=parse(raw,{blockTextElements:{script:true,style:true}});
      const q=s=>doc.querySelector(s), all=s=>doc.querySelectorAll(s);
      const attr=(s,k="content")=>q(s)?.getAttribute(k)||"";
      row.title=q("title")?.text.trim()||"";
      row.description=attr("meta[name=description]");
      row.canonical=attr("link[rel=canonical]","href");
      row.og=attr('meta[property="og:title"]');
      row.twitter=attr('meta[name="twitter:card"]');
      row.lang=attr("html","lang");row.dir=attr("html","dir");
      row.noindex=/noindex/i.test(attr("meta[name=robots]")+" "+(r.headers.get("x-robots-tag")||""));
      row.h1=all("h1").length;
      row.alternates=Object.fromEntries(all("link[hreflang]").map(a=>[a.getAttribute("hreflang"),a.getAttribute("href")]));
      flag(row.noindex && (row.sitemap||core.has(p)),"noindex");
      const lang=p.match(/^\/(en|fr|es|pt|ar|ru)(?:\/|$)/)?.[1];
      flag(lang && (lang!==row.lang || row.dir!==(lang==="ar"?"rtl":"ltr")),"language");
      if(!row.noindex){
        flag(!row.canonical.startsWith(official+"/") || !pathOf(row.canonical),"canonical");
        flag((row.sitemap || /^.*\?page=\d+$/.test(p)) && pathOf(row.canonical)!==p,"canonical-target");
        flag(!row.og || !row.twitter, "social-metadata");
        flag(!row.title || !row.description || row.h1!==1,"metadata");
      }
      for(const [key,url] of Object.entries(row.alternates)){
        flag(!/^(en|es|fr|ru|pt|ar|x-default)$/.test(key)||!url?.startsWith(official+"/")||!pathOf(url),"hreflang");
      }
      flag(all("img").some(el=>!el.hasAttribute("alt")||(!el.getAttribute("alt")?.trim() && el.getAttribute("aria-hidden")!=="true" && el.getAttribute("width")!=="1")),"image-alt");
      for(const el of all('script[type="application/ld+json"]')){
        try {JSON.parse(el.innerHTML);}catch{flag(true,"invalid-json-ld");}
      }
      if(core.has(p)) for(const el of all("img[src],link[rel=stylesheet],script[src]")){
        const src=el.getAttribute("src")||el.getAttribute("href");
        const dest=src&&pathOf(src,p);
        if(dest)assets.add(dest);
      }
      const body=q(".blog-article .markdown-content")||q(".news-article");
      if(body){
        const text=body.text.trim().replace(/\s+/g," ");
        row.digest=digest(text);
        flag(!row.noindex && /this article (?:will|explores)|^when selecting\b/i.test(text),"article-template");
      }
      if(p.startsWith("/en/products/")){
        const panel=q('[data-product-panel="technical"]');
        if(panel){
          flag(/Available on request|[\u4e00-\u9fff]/.test(panel.text),"specification");
          row.pending=panel.querySelectorAll(".engineering-review li").map(li=>li.text.trim());
          row.model=attr('input[name="productModel"]',"value");
        }
      }
      if(weekly) {
        row.links=[...new Set(all("a[href]").map(a=>a.getAttribute("href")).filter(x=>x&&!x.startsWith("#")).map(x=>pathOf(x,p)).filter(Boolean))];
        for(const target of row.links){
          if(p!==target)inbound.add(target);
          if(target!==p && !visited.has(target)) queue.add(target);
        }
      }
    } catch(e){flag(true,e.message.slice(0,150));}
    finally {row.ms=Date.now()-start;}
  }
  while(queue.size && visited.size<limit){
    const batch=Array.from(queue).slice(0,local?4:2);
    for(const url of batch)queue.delete(url);
    await Promise.all(batch.filter(url=>!visited.has(url)).map(url=>{visited.add(url);return check(url);}));
    if(!local)await sleep(500);
    if(visited.size%200<4)console.log(mode,visited.size,queue.size);
  }
  if(queue.size)report("/","limit reached, remaining "+queue.size);
  if(weekly){
    const known=new Map();
    for(const [p,row] of Object.entries(pages)){
      if(row.sitemap) for(const [language,url] of Object.entries(row.alternates||{})){
        const target=pages[pathOf(url)];
        if(language!=="x-default" && (!target?.sitemap || pathOf(target.alternates?.[row.lang])!==p))report(p,"alternate-return-"+language);
      }
      if(row.sitemap && !inbound.has(p) && p!=="/en")report(p,"orphan-candidate");
      if(row.redirect && pages[row.redirect]?.redirect)report(p,"redirect-chain");
      if(!row.noindex && pathOf(row.canonical||"")===p)for(const key of ["title","description","digest"]){
        if(!row[key])continue;
        const k=key+":"+row[key];
        if(known.has(k))report(p,"duplicate-"+key+" "+known.get(k));
        else known.set(k,p);
      }
    }
  }
  for(const p of assets){
    try {const a=await request(p); if(!a.ok)report(p,"resource-"+a.status);await a.body?.cancel();}
    catch{report(p,"resource-failed");}
  }
  let form="skipped outside local environment";
  if(local){
    const r=await request("/api/inquiry",{method:"POST",headers:{"content-type":"application/json"},body:"{}"});
    form=r.status;if(form!==400)report("/api/inquiry","empty payload "+form);
  }
  const stamp={origin:origin.origin,date:date(),mode,sitemap:map.size,visited:visited.size,assets:assets.size,form};
  await save(mode+"-"+date(),{...stamp,errors,pages});
  console.log(JSON.stringify({...stamp,issues:errors.length}));
  return errors.length;
}
async function monthly(){
  const input=process.env.QUALITY_METRICS;
  const report={date:date(),questions,source:input?"aggregate export":"not configured"};
  if(input){
    const {queries=[],totals={},answers=[],competitors=[]}=JSON.parse(await fs.readFile(input,"utf8"));
    const rate=(a,b)=>Number.isFinite(a)&&b>0?a/b:null;
    report.search=queries.map(({query,url,impressions,previousImpressions,clicks,previousClicks,indexed})=>({
      query,url,brand:/cowin\s*magnet/i.test(query),impressions,clicks,indexed,ctr:rate(clicks,impressions),
      delta:Number.isFinite(previousImpressions)&&Number.isFinite(impressions)?impressions-previousImpressions:null,
      review:previousClicks>0 && Number.isFinite(clicks) && clicks<previousClicks*0.8
    }));
    report.rfqRate=rate(totals.inquiries,totals.sessions);
    report.aiVisits=totals.aiVisits;report.aiQualified=totals.aiQualified;
    const valid=answers.filter(r=>questions.includes(r.question)&&r.platform&&r.date);
    for(const key of ["mentioned","cited"]){
      const rows=valid.filter(r=>typeof r[key]==="boolean");
      report[key]=rate(rows.filter(r=>r[key]).length,rows.length);
    }
    report.citations={};
    for(const r of valid.filter(r=>r.cited&&r.url?.startsWith(official+"/")))report.citations[r.url]=(report.citations[r.url]||0)+1;
    report.competitorChanges=competitors.filter(r=>r.previousDigest&&r.digest&&r.previousDigest!==r.digest).map(r=>r.url);
  }
  await save("monthly-"+date(),report);
  console.log(report.source);
}
if(command==="watch"){
  let last="";
  for(;;){
    try{
      const now=date();
      if(now!==last){
        await probe("daily");
        if (new Date(now).getUTCDay()===1)await probe("weekly");
        if (now.endsWith("-01"))await monthly();
        last=now;
      }
      await releaseLocalDrafts();
    }catch(e){console.error(e.message);}
    await sleep(600000);
  }
}else if(command==="monthly")await monthly();
else if(await probe(command))process.exitCode=1;
