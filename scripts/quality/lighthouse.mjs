import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
import fs from 'node:fs';
import desktop from 'lighthouse/core/config/desktop-config.js';
const [base,file]=process.argv.slice(2);
if(!base || !file || !["localhost","127.0.0.1"].includes(new URL(base).hostname) || fs.existsSync(file)) throw Error("Use a localhost URL and a new output path");
const chrome=await launch({chromePath:process.env.CHROME_PATH,chromeFlags:['--headless=new','--no-first-run','--disable-extensions','--mute-audio','--disable-background-networking'],logLevel:'error'});
const paths=['/en','/en/products/permanent-overband-magnetic-separator','/en/blog/how-to-choose-overband-magnetic-separator','/en/industries/mining','/en/request-quote',"/en/blog/cross-belt-magnetic-separator-selection-and-installation-guidelines-for-optimal-performanc"];
const report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):[];
try{for(let trial=1;trial<=3;trial++)for(const path of paths)for(const device of ['mobile','desktop']){
 if(report.some(r=>r.trial===trial&&r.path===path&&r.device===device&&!r.err))continue;
 const rec={path,device,trial};
 try{const {lhr:l}=await lighthouse(base+path,{port:chrome.port,logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo'],output:'json',maxWaitForLoad:32000,blockedUrlPatterns:['*://*.facebook.com/*','*://*.googletagmanager.com/*']},device==='desktop'?desktop:undefined);
 if(l.runtimeError)throw Error(l.runtimeError.message)
 rec.version=l.lighthouseVersion;rec.scores=Object.fromEntries(Object.entries(l.categories).map(([k,v])=>[k,Math.round(100*v.score)]));for(const [k,v] of Object.entries({lcp:'largest-contentful-paint',cls:'cumulative-layout-shift',tbt:'total-blocking-time',fcp:'first-contentful-paint',size:'total-byte-weight',ttfb:'server-response-time'}))rec[k]=l.audits[v]?.numericValue;
 rec.flags=Object.values(l.audits).filter(a=>a.score!=null&&a.score<0.9).map(a=>a.id);rec.evidence=Object.values(l.audits).filter(a=>a.score===0&&a.scoreDisplayMode==='binary').slice(0,12).map(a=>[a.id,a.details?.items?.slice(0,4).map(v=>v.node?.selector||v.selector||v.url)]);
 }catch(e){rec.err=String(e).slice(0,250)}
 console.log(path,device,trial,rec.scores?.performance,rec.lcp,rec.err||'');report.push(rec);fs.writeFileSync(file,JSON.stringify(report,null,1));if(report.length>=2&&report.slice(-2).every(r=>r.err))throw Error('check environment');
}}finally{await chrome.kill()}
