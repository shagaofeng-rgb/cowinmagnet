import Link from "next/link";
import { qualityRows } from "@/lib/qualityDesk";
import { readConversionTotals } from "@/lib/analyticsDatabase";
import { inquiryMetrics, readInquiryConversions } from "@/lib/inquiryStore";
import { getAdminDateRange } from "@/lib/adminDateRange";
import AdminDateRangeFilter from "@/components/admin/AdminDateRangeFilter";
import { requireAdminSession } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
export const metadata = {title:"内容与参数审核 | COWIN MAGNET"};
const tabs={products:"产品与参数",articles:"文章审核",history:"修订记录",conversion:"转化分析"};
const labels={view_product:"查看产品",select_product:"选择产品",start_equipment_selection:"开始选型",complete_equipment_selection:"提交选型",click_request_quote:"点击报价",start_form:"开始填表",submit_form_attempt:"尝试提交",form_invalid_email:"联系方式校验",form_invalid_phone:"电话格式校验",form_invalid_consent:"未勾选同意",form_invalid_attachmentNote:"图纸链接校验",form_invalid_name:"姓名校验",form_invalid_message:"需求校验",form_invalid_other:"其他校验",submit_form_success:"客户端成功回执",submit_form_error:"提交失败",download_datasheet:"下载资料",click_whatsapp:"WhatsApp 点击",click_email:"邮件点击"};
async function Conversions({params}){
  const range=getAdminDateRange(params,{defaultPreset:"month"});
  const [rows,stats]=await Promise.all([
    readInquiryConversions(range).then(leads => readConversionTotals(range,[...new Set(leads.map(l=>l.sessionId).filter(Boolean))])).catch(()=>null),
    inquiryMetrics(range).catch(()=>null)
  ]);
  const count=k=>rows ? (rows[k]?.n ?? 0) : null;
  const rate=(end,start)=>start&&end!=null?(100*end/start).toFixed(1)+"%":"—";
  const metrics=[["客户询盘",stats?.total],["有效询盘",stats?.qualified],["已报价及成交",stats?.quoted],["独立联系人",stats?.contacts],["AI 搜索来源询盘",stats?.ai],["AI 搜索有效询盘",stats?.aiQualified],["AI 搜索浏览",rows ? rows.page_view?.ai ?? 0 : null],["表单完成率",rate(rows?.start_form?.converted, rows?.start_form?.sessions)],["产品访问会话转化率",rate(rows?.view_product?.converted,rows?.view_product?.sessions)],...Object.entries(labels).map(([key,label])=>[label,count(key)])];
  return <><AdminDateRangeFilter range={range}/><div className="quality-metrics">{metrics.map(([k,v])=><div key={k}>{k}<strong>{v??"—"}</strong></div>)}</div>
    {(!rows || !stats) && <p role="alert">部分统计暂不可用，请刷新重试。</p>}
    {rows && <details><summary>抓取监测</summary><p>自动抓取页面浏览量 {rows.page_view?.automatic ?? 0}</p></details>}
    <Link href="/admin/search-console">搜索词及页面表现 →</Link></>;
}
export default async function QualityPage({searchParams}){
  await requireAdminSession();
  const params=await searchParams;
  const tab=Object.hasOwn(tabs,params.tab)?params.tab:"products";
  const q=String(params.q||"").toLowerCase().trim().slice(0,128);
  const source=tab==="conversion"?[]:await qualityRows(tab);
  const matches=source.filter(r=>(!q||[r.title,r.slug,r.category,r.summary,r.record?.target].join(" ").toLowerCase().includes(q))&&(!params.pending||r.notes.length));
  const last=Math.max(1,Math.ceil(matches.length/12));
  const page=Math.min(last,Math.max(1,parseInt(params.page,10)||1));
  const href=i=>"?"+new URLSearchParams({tab,q,page:String(i),...(params.pending?{pending:"1"}:{})});
  return <div className="admin-page quality-desk">
    <header className="admin-page-head"><h1>内容与参数审核</h1><Link href="/admin/link-audit">内链检查 →</Link></header>
    <nav>{Object.entries(tabs).map(([k,v])=><Link key={k} aria-current={k===tab?"page":undefined} href={"?tab="+k}>{v}</Link>)}</nav>
    {params.error && <p role="alert">未保存。请检查必填字段、语言、链接路径或导入文件格式。</p>}
    {tab==="conversion"?<Conversions params={params}/>:<>
    <form className="quality-filter"><input value={tab} readOnly type="hidden" name="tab"/><input aria-label="搜索" placeholder="名称、型号或网址" name="q" defaultValue={q}/><label><input name="pending" type="checkbox" defaultChecked={!!params.pending} value="1"/> 待核对</label><button>查询</button>
      {tab!=="history" && <a href={"/api/admin/quality?type="+tab}>导出 CSV</a>}
      {tab==="products" && <Link href="/admin/products/research">技术资料审核 →</Link>}</form>
    <section className="admin-panel"><header>共 {matches.length} 条 · 第 {page} / {last} 页</header>
      {matches.slice((page-1)*12,page*12).map(r=><details key={r.slug}>
        <summary><strong>{r.title}</strong> · {r.summary}{r.notes.length?" · "+r.notes.length+" 项待核对":""}</summary>
        {r.record?<><p>{r.stamp} · {r.record.target} · {r.record.locale} · {r.record.reviewer} · {r.record.source}</p><pre>{r.record.content||JSON.stringify(r.record.items,null,2)}</pre></>:<>
          <p>{r.category} · {r.slug}</p><div className="quality-preview"><strong>{r.seoTitle} | COWIN MAGNET</strong><br/>{r.visible?<a href={r.url.replace("https://www.cowinmagnet.com","")}>{r.url}</a>:r.url}<p>{r.description}</p></div>
          <p>{r.schema} · {r.visible?"index · 符合站点地图规则":"noindex · 排除"} · {r.alternates}</p>
          {r.image && <p>图片 · {r.image.startsWith("data:")?"内嵌图片":r.image}</p>}
          {r.fields?.map(f=><p key={f.label+f.value}>{f.label} · {f.value}</p>)}
          {r.table?.length>0 && <p>目录表 · {r.table.join(" / ")}</p>}
          {r.guide && <p>正文链接 {r.linkCount} · <Link href={"/en/engineering#"+r.guide}>相关选型资料</Link> · {r.source||"来源待补充"}</p>}
        </>}
        {r.notes.length>0 && <p>待核对 · {r.notes.join(" / ")}</p>}
      </details>)}
      <nav>{page>1&&<Link href={href(page-1)}>上一页</Link>}{page<last&&<Link href={href(page+1)}>下一页</Link>}</nav>
    </section>
    <section className="admin-panel">
      {tab==="products" && <details><summary>批量导入待审核参数</summary><form method="post" encType="multipart/form-data" action="/api/admin/quality"><input type="hidden" name="kind" value="参数批次"/><a href="/engineering/parameter-template.json" download>下载 JSON 模板</a><input type="file" name="batch" accept=".json" required aria-label="选择参数文件"/><button>保存审核批次</button></form></details>}
      <details><summary>新建修订记录</summary><form method="post" action="/api/admin/quality" className="quality-record">
        <label>类型<select name="kind"><option>编辑修订</option><option>重定向申请</option></select></label>
        <label>语言<select name="locale">{["en","es","ru","ar","fr","pt"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>标题<input name="title" required/></label><label>页面路径<input name="target" required/></label>
        <label>资料来源<input name="source" required/></label><label>审核人<input name="reviewer" required/></label>
        <label>修订内容或新路径<textarea name="content" required rows={5}/></label><button>保存草稿</button>
      </form></details>
    </section></>}
  </div>;
}
