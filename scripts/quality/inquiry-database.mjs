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
}finally{await db.close();}
