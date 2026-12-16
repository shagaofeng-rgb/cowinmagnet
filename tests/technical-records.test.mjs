import test from "node:test";
import assert from "node:assert/strict";
import { products } from "../data/products.ts";
import { technicalRecords } from "../lib/technicalRecords.js";
import { getProductInquiryModel } from "../lib/productDisplay.ts";

test("three reference layouts preserve audited fields and flag unconfirmed specifications", () => {
  for(const [slug,model] of [["permanent-overband-magnetic-separator",""],["rcdd-type-self-cooling-self-dumping-electromagnetic-iron-remover","RCDD"],["dls-type-window-metal-detector","DLS"]]) {
    const item = {...products.find(p => p.slug===slug), specs:[]};
    const r = technicalRecords(item, getProductInquiryModel(item), [], ["Model","Test conditions"]);
    assert.equal(r.rows[0]?.value||"",model);
    assert.ok(r.pending.includes("Test conditions"));
    if(model==="RCDD"){
      assert.equal(r.table.rows[0][0],"RCDD-5");
      assert.equal(r.table.rows[0][r.table.columns.indexOf("Weight (kg)")],"950");
      assert.ok(!JSON.stringify(r.table).includes("额定"));
    }
  }
});
