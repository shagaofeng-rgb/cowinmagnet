import assert from "node:assert/strict";
import test from "node:test";
import { pairDurations, meanDuration, isAutomated, audienceSQL } from "../lib/analyticsQuality.js";
import { fieldEdition } from "../lib/fieldEdition.js";
import december from "../data/decemberEditions.json" with { type: "json" };
import translations from "../data/engineeringLanguages.json" with { type: "json" };
import { fieldGuides,glossary } from "../data/engineering.ts";
import { products } from "../data/products.ts";
import nodemailer from "nodemailer";
import { sendInquiryNotification } from "../lib/inquiryNotification.js";

test("visible time pairs by navigation, hides missing and ambiguous values, and ignores duplicate beacons",()=>{
  const view={type:"page_view",timestamp:"2026-12-01",page:"/en",visitorId:"v",sessionId:"s",eventId:"a"};
  const end={...view,type:"session_end",duration:10};
  const paired=pairDurations([view,end,{...end,duration:15},end,{...view,eventId:"b"},{...end,page:"/es",duration:22}]);
  assert.deepEqual(paired.map(e=>e.duration),[15,null]);
  assert.equal(meanDuration(paired),15);
  assert.equal(meanDuration([]),null);
  assert.equal(meanDuration(pairDurations([view,view,end])),null);
});
test("automated signals and reader filters are independent of query limits",()=>{
  for(const userAgent of ["Googlebot","crawler","bingbot","Chrome-Lighthouse","HeadlessChrome","Playwright"]) assert.ok(isAutomated({userAgent}));
  assert.equal(isAutomated({userAgent:"Mozilla/5.0 (Linux; Android 13) Chrome/121.0 Mobile Safari/537.36"}),false);
  const args=[1,2]; const clause=audienceSQL(args);
  assert.equal(args.length,6); assert.ok(clause.includes("$6")); assert.doesNotMatch(clause,/LIMIT/);
});
test("all reviewed revisions link to a real product and a product-specific RFQ and yield to later edits",()=>{
  for(const [slug,e] of Object.entries(december)){
    assert.ok(products.some(p=>p.slug===e.product));
    const post={slug,title:e.original,updatedAt:e.revision,status:"published",content:"Original text"};
    const revised=fieldEdition(post);
    assert.ok(revised.content.includes("/en/products/"+e.product));
    assert.ok(revised.content.includes("/en/request-quote?product="+e.product));
    for(const patch of [{status:"draft"},{title:"new"},{updatedAt:"2026-12-27"}]){
      const later={...post,...patch}; assert.equal(fieldEdition(later),later);
    }
  }
});
test("engineering languages cover every section, question, term and comparator",()=>{
  for(const lang of ["es","fr","pt","ar","ru"]){
    const t=translations[lang];
    assert.deepEqual(t.topics.map(row=>row.length),fieldGuides.map(g=>g.questions.length*2));
    assert.equal(t.terms.length,glossary.length*2);
    assert.ok(t.options.length===5 && t.options.every(row=>row.length===4));
  }
});
test("SMTP requires acceptance of the primary mailbox even when a copy succeeds",async t=>{
  const original={...process.env};
  Object.assign(process.env,{SMTP_HOST:"example.invalid",SMTP_USER:"QA",SMTP_PASS:"fixture",INQUIRY_BCC_EMAILS:"copy@example.invalid"});
  t.after(()=>{for(const k of ["SMTP_HOST","SMTP_USER","SMTP_PASS","INQUIRY_BCC_EMAILS"]) {
    if(original[k]===undefined) delete process.env[k]; else process.env[k]=original[k];
  }});
  let accepted=["copy@example.invalid"];
  let to=[];
  t.mock.method(nodemailer,"createTransport",()=>({sendMail:async input=>{to=input.envelope.to;return {accepted}},close(){}}));
  const rejected=await sendInquiryNotification({name:"test"},{text:"test"});
  assert.equal(rejected.sent,false);
  assert.equal(rejected.reason,"smtp-primary-rejected");
  accepted=["info@cowinmagnet.com"];
  assert.ok((await sendInquiryNotification({name:"qa",email:"monthly-form-test@cowinmagnet.com"},{text:"qa"})).sent);
  assert.deepEqual(to,["info@cowinmagnet.com"]);
});
