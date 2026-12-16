import { requireAdminApi } from "@/lib/adminApi";
import { products } from "@/data/products";
import { saveCmsItem } from "@/lib/cmsStore";
import { asCsv, checkImport, editorialReview } from "@/lib/editorialReview";
import { qualityRows } from "@/lib/qualityDesk";
import { listInquirySubmissions } from "@/lib/inquiryStore";
import { getAdminDateRange } from "@/lib/adminDateRange";

export const dynamic="force-dynamic";
export async function GET(request){
  const unauthorized=await requireAdminApi();
  if(unauthorized) return unauthorized;
  const q=new URL(request.url).searchParams;
  const type=q.get("type");
  let rows;
  if(type==="inquiries"){
    const range=getAdminDateRange(q,{allowAll:true,defaultPreset:"all"});
    const data=await listInquirySubmissions({q:q.get("q")||"",country:q.get("country")||"all",status:q.get("status")||"all",page:q.get("page"),pageSize:q.get("pageSize"),startDate:range.startDate,endDate:range.endDate});
    rows=[["编号","时间","公司","国家","邮箱","电话","来源页","状态","跟进记录"],...data.rows.map(r=>[r.id,r.submittedAt,r.company,r.country,r.email,r.phone,r.sourcePath,r.status,r.internalNote])];
  } else {
    if(!["products","articles"].includes(type))return Response.json({error:"type"},{status:400});
    const items=await qualityRows(type);
    rows=[["标识","标题","分类","型号或状态","规范地址","标题预览","描述","多语言","结构化数据","待复核","参数","目录表字段"],...items.map(r=>[r.slug,r.title,r.category,r.summary,r.url,r.seoTitle,r.description,r.alternates,r.schema,r.notes.join(" / "),JSON.stringify(r.fields||[]),r.table?.join(" / ")])];
  }
  return new Response(asCsv(rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="'+type+'.csv"'}});
}

export async function POST(request){
  const unauthorized=await requireAdminApi();
  if(unauthorized)return unauthorized;
  const origin=request.headers.get("origin");
  if(origin&&new URL(origin).host!==request.headers.get("host")) return new Response(null,{status:403});
  const form=await request.formData();
  const val=k=>String(form.get(k)||"").trim().slice(0,2000);
  const kind=val("kind");
  const go=path=>new Response(null,{status:303,headers:{Location:"/admin/quality?"+path}});
  const record={type:"quality-review",slug:crypto.randomUUID(),status:"draft",kind,title:val("title"),target:val("target"),source:val("source"),reviewer:val("reviewer"),locale:val("locale")};
  if(kind==="参数批次"){
    const file=form.get("batch");
    if(!file?.size||file.size>300000)return go("error=batch");
    try {
      record.items=checkImport(JSON.parse(await file.text()),new Set(products.map(p=>p.slug)));
    }catch{return go("error=batch")}
    record.title="参数导入 · "+record.items.length+" 条";
  }else if(kind==="编辑修订" || kind==="重定向申请"){
    if(!record.title||!record.target||!record.reviewer)return go("error=required");
    record.content=String(form.get("content")||"").trim().slice(0,30000);
    if(kind==="重定向申请" && ![record.content,record.target].every(path=>/^\/(en|fr|ar|es|pt|ru)\/[a-z0-9/-]+$/.test(path)))return go("error=path");
    record.notes=editorialReview(record).issues;
  }else return go("error=kind");
  await saveCmsItem(record);
  return go("tab=history");
}
