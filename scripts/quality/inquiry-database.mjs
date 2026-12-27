// Optional disposable PostgreSQL test. Install @electric-sql/pglite outside production.
// This process replaces node-postgres before importing any store. No network connection.
import assert from "node:assert/strict";
import pg from "pg";
import {createRequire} from "node:module";
import path from "node:path";
const requireFrom = createRequire(path.resolve(process.env.QUALITY_DEPS || ".", "package.json"));
const {PGlite} = requireFrom("@electric-sql/pglite");
const db = new PGlite();
await db.waitReady;
process.env.DATABASE_URL = "postgresql://localhost:1/disposable";
for(const name of ["DATABASE_URL_UNPOOLED","POSTGRES_URL","POSTGRES_URL_NON_POOLING"])delete process.env[name];
pg.Pool = class LocalPool {
  async connect(){ return this; }
  release(){}
  on(){}
  async query(statement, params=[]){
    const values=params.map(v=>v instanceof Date?v.toISOString():v && typeof v==="object"&&!Array.isArray(v)?JSON.stringify(v):v);
    const result=await db.query(statement,values);
    return {...result,rowCount:result.affectedRows??result.rows.length};
  }
};
try{
  const store=await import("../../lib/inquiryStore.js");
  const payload={name:"ISOLATED RFQ",email:"local@example.invalid",productModel:"RCYD",attribution:{sessionTouch:{channel:"ai_search"}}};
  const id="local-qa-inquiry";
  assert.equal((await store.saveInquirySubmission(payload,id)).duplicate,false);
  assert.equal((await store.saveInquirySubmission(payload,id)).duplicate,true);
  assert.equal((await store.getInquirySubmissionDetail(id)).inquiry.payload.productModel,"RCYD");
  console.log("PASS schema initialization, idempotent save and detail");
  await store.saveInquirySubmission({...payload,formType:"test"},"local-qa-test");
  await db.exec("BEGIN");
  await store.updateInquiryStatus(id,"qualified","check dimensions");
  await store.updateInquiryStatus(id,"quoted","sent proposal");
  const detail=(await store.getInquirySubmissionDetail(id)).inquiry;
  assert.match(detail.internalNote,/check dimensions/);
  assert.ok(detail.payload.salesEvents.qualified_inquiry && detail.payload.salesEvents.quotation_sent);
  const totals=await store.inquiryMetrics({startDate:"2020-01-01",endDate:"2040-01-01"});
  assert.deepEqual(totals,{total:1,contacts:1,qualified:1,quoted:1,ai:1,aiQualified:1});
  console.log("PASS follow-up history, milestones, deduplication, test filtering, AI attribution");
  await db.exec("ROLLBACK");
  const original=(await store.getInquirySubmissionDetail(id)).inquiry;
  assert.equal(original.status,"new");
  assert.equal(original.payload.salesEvents,undefined);
  assert.equal(original.payload.productModel,"RCYD");
  console.log("PASS rollback preserves original inquiry");
  const analytics=await import("../../lib/analyticsDatabase.js");
  const range={startDate:new Date("2020-01-01"),endDate:new Date("2040-01-01")};
  assert.equal((await store.readInquiryConversions(range)).length,1);
  await analytics.readDatabaseEvents(range);
  await db.exec(`
    INSERT INTO analytics_events(id,type,visitor_id,session_id,page,event_time,payload)
    SELECT 'sample-'||n,'page_view','v'||(n%91),'s'||n,'/en',now()-n*interval '1 second',
      CASE WHEN n=1 THEN '{"userAgent":"Googlebot"}' WHEN n=2 THEN '{"isTest":true}' WHEN n=3 THEN '{"operatorTraffic":true}' ELSE '{}' END::jsonb
    FROM generate_series(1,20008) n`);
  const totalsByType=await analytics.readConversionTotals(range,["s4"]);
  assert.equal(totalsByType.page_view.n,20005);
  assert.equal(totalsByType.page_view.automatic,1);
  assert.equal(totalsByType.page_view.converted,1);
  const views=await analytics.readDatabaseEvents({...range,report:true});
  assert.equal(views.length,20005);
  assert.equal(new Set(views.map(v=>v.visitorId)).size,91);
  assert.equal((await analytics.readDatabaseVisitorHistory({visitorIds:["v1"]})).length>=1,true);
  console.log("PASS full range aggregation 20008 events, 20005 eligible page views, 91 visitors, 1 converted session");
  const cms=await import("../../lib/cmsStore.js");
  await db.exec("CREATE TABLE cms_items(type text,slug text,published_at timestamptz,created_at timestamptz,payload jsonb)");
  for(const status of ["published","draft","offline","archived","private","deleted"]){
    await db.query("INSERT INTO cms_items(type,slug,payload) VALUES ('blog',$1,$2)",[status,JSON.stringify({slug:status,status,content:"Detailed text"})]);
  }
  assert.equal((await cms.getPublicCmsCards("blog")).length,1);
  assert.equal((await cms.getPublicCmsCards("blog","published"))[0].content,"Detailed text");
  assert.equal((await cms.getPublicCmsCards("blog","draft")).length,0);
  await db.exec("ALTER TABLE cms_items RENAME TO cms_unavailable");
  assert.equal((await cms.getPublicCmsCards("blog")).length,1);
  await assert.rejects(cms.getPublicCmsCards("news"));
  console.log("PASS CMS projections, draft isolation, last good read and cold outage");
}finally{await db.close();}
