import assert from "node:assert/strict";
import test from "node:test";
import {editorialReview, checkImport, asCsv} from "../lib/editorialReview.js";
import {validDrawingLink, validPhone} from "../lib/contactRules.js";
import {fieldEdition} from "../lib/fieldEdition.js";
import {technicalRecords} from "../lib/technicalRecords.js";
import {products} from "../data/products.ts";
import {readEngineeringPrefill} from "../lib/engineeringPrefill.js";
import editions from "../data/fieldEditions.json" with {type:"json"};
import answers from "../data/equipmentAnswers.json" with {type:"json"};
import prompts from "../data/equipmentQuestions.json" with {type:"json"};

test("every catalogue entry has a process question and every model row aligns",()=>{
  for(const p of products){
    assert.ok(prompts[p.slug],p.slug);
    assert.ok(answers[p.slug]?.length>90,p.slug);
    const rec=technicalRecords(p,p.inquiryModel,[],["Power"]);
    assert.ok(!JSON.stringify(rec).includes("Available on request"));
    if(p.specificationTable){
      assert.ok(rec.table?.rows.length,p.slug);
      assert.ok(!/[\u3400-\u9fff]/u.test(JSON.stringify(rec.table)));
      for(const row of rec.table.rows)assert.equal(row.length,rec.table.columns.length);
    }
  }
  assert.equal(new Set(Object.values(prompts)).size,products.length);
  assert.equal(new Set(Object.values(answers)).size,products.length);
});
test("editorial substitutions are scoped to matching imported revisions",()=>{
  for(const [slug,e] of Object.entries(editions)){
    const original={slug,title:e.original,updatedAt:"2026-10-01T12:00:00Z",status:"published",content:"This article will explore products.\n\n## Design\n\nThe equipment is ISO certified with 99% recovery."};
    const post=fieldEdition(original);
    assert.ok(products.some(p=>p.slug===e.product));
    assert.notEqual(post.excerpt,post.content.split("\n")[0]);
    assert.doesNotMatch(post.content,/99%|ISO certified|this article/i);
    assert.match(post.content,/\]\(\/en\/products\//);
    for(const revised of [{status:"draft"},{updatedAt:undefined},{title:"new title"},{content:"Revised introduction"},{updatedAt:"2026-12-17"}]){
      const changed={...original,...revised};
      assert.equal(fieldEdition(changed),changed);
    }
  }
});
test("the purity trial guide replaces unverified case studies only on the imported revision",()=>{
  const slug="optimizing-material-purity-high-intensity-magnetic-separator-design-and-application-criter";
  const source={slug,title:editions[slug].original,status:"published",updatedAt:"2026-12-16",content:"This article explains separation.\n\n## Case study\n\nA fictional customer reported excellent results."};
  const guide=fieldEdition(source);
  assert.match(guide.content,/both discharge streams/);
  assert.doesNotMatch(guide.content,/fictional customer|This article/i);
  assert.match(guide.content,/request-quote\?product=hjlh-wet-vertical-ring-high-gradient-magnetic-separator/);
  assert.match(guide.content,/products\/rcyd-type-permanent-magnet-self-dumping-iron-remover/);
  assert.equal(fieldEdition({...source,updatedAt:"2026-12-18"}).content,source.content);
});
test("contact and drawing hygiene",()=>{
  for(const v of ["1234","......  ","+44-abc-234","1234567890123456"])assert.equal(validPhone(v),false);
  assert.equal(validPhone("+1 202 555 0105"),true);
  assert.equal(validDrawingLink("https://example.invalid/drawing?x=2"),true);
  for(const v of ["javascript:alert(1)","//example.invalid","http://a","https://a:b@x.com","data:","text"])assert.equal(validDrawingLink(v),false);
});
test("serious claims, unsafe links and unsupported imports enter review",()=>{
  for(const content of ["CE Certification","99% separation efficiency","98%+ recovery rate","[open](javascript:run)"]) assert.ok(editorialReview({content}).blocking.length);
  assert.equal(editorialReview({title:"Belt width",content:"Send belt width and a sketch."}).blocking.length,0);
  const row={slug:products[0].slug,field:"weight",locale:"en",source:"ref",version:"v1",value:"test"};
  assert.throws(()=>checkImport([row],new Set()));
  assert.throws(()=>checkImport([{...row,source:""}],new Set([row.slug])));
  assert.equal(checkImport([row],new Set([row.slug]))[0].field,"weight");
  assert.ok(asCsv([["=1+1"]]).includes("'=1+1"));
});
test("untrusted selector values are discarded",()=>{
  assert.equal(readEngineeringPrefill({goal:"bad",rate:"3000 m",depthMm:"Infinity",sector:"9"},{materialOptions:[],targetOptions:[]}),undefined);
});

test("the local scheduler releases only reviewed manual drafts at China midnight",async()=>{
  const {due}=await import("../scripts/quality/scheduled-news.mjs");
  const item={type:"news",status:"draft",title:"Conveyor review",content:"Inspect the feeding process.",scheduledFor:"2027-01-01",publishedAt:"2027-01-01"};
  const midnight=Date.parse("2026-12-31T16:00:00Z");
  assert.ok(due(item,midnight));
  assert.equal(due(item,midnight-1),false);
  for(const patch of [{scheduledFor:""},{type:"blog"},{status:"archived"},{excerpt:"99% recovery rate"},{seoTitle:"CE Certification"}])assert.ok(!due({...item,...patch},midnight));
});

test("blocking cookies and browser storage does not interrupt a quotation", async()=>{
  const {getClientTrackingIdentity}=await import("../lib/clientTrackingIdentity.js");
  const w=globalThis.window;
  try{
    globalThis.window={get localStorage(){throw new Error("unavailable");}};
    assert.deepEqual(getClientTrackingIdentity(),{visitorId:"",sessionId:""});
  }finally{
    if(w===undefined)delete globalThis.window;
    else globalThis.window=w;
  }
});
