import { requireAdminSession } from "@/lib/adminAuth";
import { inquiryApplicationDetails } from "@/lib/inquiryApplicationDetails";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getInquirySubmissionDetail } from "@/lib/inquiryStore";
import { safeSitePath, safeSiteUrl } from "@/lib/siteUrlSafety";

export const dynamic = "force-dynamic";

const statusLabels = {
  new: "新询盘",
  pending: "待联系",
  contacted: "已联系",
  qualified: "有效线索",
  quoted: "已报价",
  won: "已成交",
  lost: "未成交",
  spam: "垃圾信息",
  archived: "已归档"
};

const notificationLabels = {
  sent: "已通知 info@cowinmagnet.com",
  pending: "已保存，等待通知",
  retry: "通知待重试",
  sending: "正在发送通知",
  failed: "通知发送失败",
  "not-tracked": "历史记录未记录通知状态"
};

const eventLabels = {
  page_view: "浏览页面",
  session_end: "结束浏览",
  scroll_depth: "页面滚动",
  form_submit: "提交表单",
  submit_inquiry: "提交询盘",
  form_success: "表单提交成功",
  click_whatsapp: "点击 WhatsApp",
  click_email: "点击邮箱",
  click_phone: "点击电话",
  outbound_link_click: "点击外部链接"
};

function text(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ") || "-";
  return String(value || "").trim() || "-";
}

function formatDateTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(new Date(value));
}

function touchSummary(touch = {}) {
  return [touch.channel, touch.source, touch.medium, touch.campaign]
    .filter(Boolean)
    .map(String)
    .join(" · ") || "未记录";
}

function detailsFromPayload(inquiry) {
  const payload = inquiry.payload || {};
  const fields = [
    ["意向产品", payload.productName || payload.productRequirement || payload.requiredProduct],
    ["产品型号", payload.productModel],
    ["产品系列", payload.productFamily],
    ["应用行业", payload.applicationIndustry || payload.industry],
    ["处理物料", payload.materialType || payload.material],
    ["皮带宽度", payload.beltWidth],
    ["安装位置", payload.installationPosition || payload.installation],
    ...inquiryApplicationDetails(payload, "zh"),
    ["预计数量", payload.expectedQuantity],
    ["选型信息", payload.selectionDetails],
    ["客户类型", payload.buyerType]
  ];

  return fields.filter(([, value]) => text(value) !== "-");
}

const HISTORY_PAGE_SIZE = 20;

function pageNumber(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : 1;
}

function VisitorHistory({ visitorHistory, events }) {
  if (visitorHistory.matchMethod === "unavailable") {
    return (
      <div className="admin-history-empty">
        该历史表单提交时尚未保存可验证的访客标识，因此不能安全关联浏览轨迹。新提交的表单将自动保存访客和会话标识。
      </div>
    );
  }

  if (!visitorHistory.available) {
    return <div className="admin-history-empty">分析数据库暂未连接，当前无法读取访客浏览记录。</div>;
  }

  if (!visitorHistory.events.length) {
    return <div className="admin-history-empty">已保存访客标识，但在提交前 90 天至提交后 30 天内没有可用访问事件。</div>;
  }

  return (
    <div className="admin-visitor-history">
      {events.map((event, index) => {
        const eventTouch = event.attribution?.sessionTouch || event.attribution?.lastTouch || {};
        const context = [event.channel || eventTouch.channel, event.country, event.device, event.browser]
          .filter(Boolean)
          .join(" · ");
        return (
          <article className="admin-visitor-event" key={`${event.timestamp}-${event.type}-${index}`}>
            <div className="admin-visitor-event-head">
              <strong>{eventLabels[event.type] || event.type}</strong>
              <time dateTime={event.timestamp}>{formatDateTime(event.timestamp)}</time>
            </div>
            <p>{text(text(event.pageTitle) !== "-" ? event.pageTitle : event.page)}</p>
            <div className="admin-visitor-event-meta">
              {event.page ? <span>{event.page}</span> : null}
              {event.previousPage ? <span>来自 {event.previousPage}</span> : null}
              {context ? <span>{context}</span> : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default async function AdminInquiryDetailPage({ params, searchParams }) {
  await requireAdminSession();
  const { id } = await params;
  const query = await searchParams;
  const detail = await getInquirySubmissionDetail(id);
  if (!detail) notFound();

  const { inquiry, visitorHistory } = detail;
  const payloadDetails = detailsFromPayload(inquiry);
  const detailPath = `/admin/inquiries/${encodeURIComponent(inquiry.id)}`;
  const attribution = inquiry.attribution || {};
  const sourcePath = safeSitePath(inquiry.sourcePath);
  const pageUrl = safeSiteUrl(inquiry.pageUrl);
  const historyTotalPages = Math.max(1, Math.ceil(visitorHistory.events.length / HISTORY_PAGE_SIZE));
  const historyPage = Math.min(pageNumber(query?.historyPage), historyTotalPages);
  const historyEvents = visitorHistory.events.slice((historyPage - 1) * HISTORY_PAGE_SIZE, historyPage * HISTORY_PAGE_SIZE);

  return (
    <div className="admin-page admin-inquiry-detail-page">
      <header className="admin-page-head admin-detail-head">
        <div>
          <Link className="admin-back-link" href="/admin/inquiries">返回客户表单</Link>
          <p className="eyebrow">客户线索详情</p>
          <h1>{text(inquiry.name)}</h1>
          <p>提交于 {formatDateTime(inquiry.submittedAt)}。客户浏览轨迹只按本次表单保存的访客或会话标识关联。</p>
        </div>
        <div className="admin-detail-status">
          <span className={`admin-customer-tag ${inquiry.status === "new" ? "new" : "returning"}`}>
            {statusLabels[inquiry.status] || inquiry.status}
          </span>
          <form className="admin-detail-status-form" action={`/api/admin/inquiries/${encodeURIComponent(inquiry.id)}`} method="post">
            <input type="hidden" name="returnTo" value={detailPath} />
            <select name="status" defaultValue={inquiry.status} aria-label="更新询盘状态">
              {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            <input name="note" aria-label="跟进记录" placeholder="本次跟进记录" maxLength={1200} />
            <button type="submit">保存跟进</button>
          </form>
        </div>
      </header>

      {query?.updated ? <div className="admin-alert success">询盘状态已更新。</div> : null}
      {query?.notification === "queued" ? <div className="admin-alert success">已加入邮件通知重试队列。</div> : null}
      {query?.notification === "unchanged" ? <div className="admin-alert warning">当前通知状态无需手动重试。</div> : null}

      {inquiry.internalNote && <section className="admin-panel"><h2>跟进记录</h2><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{inquiry.internalNote}</p></section>}
      <div className="admin-detail-layout">
        <section className="admin-panel admin-detail-section">
          <div className="admin-panel-headline">
            <div>
              <p className="eyebrow">客户资料</p>
              <h2>联系与项目需求</h2>
            </div>
            <span className="admin-result-count">{inquiry.formType || "inquiry"}</span>
          </div>

          <div className="admin-detail-field-grid">
            <div><span>姓名</span><strong>{text(inquiry.name)}</strong></div>
            <div><span>公司</span><strong>{text(inquiry.company)}</strong></div>
            <div><span>邮箱</span><strong><a href={`mailto:${inquiry.email}`}>{text(inquiry.email)}</a></strong></div>
            <div><span>电话 / WhatsApp</span><strong>{text(inquiry.phone)}</strong></div>
            <div><span>国家 / 地区</span><strong>{text(inquiry.country)}</strong></div>
            <div><span>来源渠道</span><strong>{text(inquiry.channel)}</strong></div>
            <div><span>邮箱通知</span><strong>{notificationLabels[inquiry.notificationStatus] || "待核实"}</strong></div>
            <div><span>通知时间</span><strong>{formatDateTime(inquiry.notificationDeliveredAt)}</strong></div>
          </div>

          {["failed", "retry"].includes(inquiry.notificationStatus) ? (
            <form action={`/api/admin/inquiries/${encodeURIComponent(inquiry.id)}`} method="post">
              <input type="hidden" name="action" value="retry_notification" />
              <button type="submit">重新发送邮箱通知</button>
            </form>
          ) : null}

          {payloadDetails.length ? (
            <>
              <h3 className="admin-detail-subheading">产品与选型信息</h3>
              <div className="admin-detail-field-grid">
                {payloadDetails.map(([label, value]) => <div key={label}><span>{label}</span><strong>{text(value)}</strong></div>)}
              </div>
            </>
          ) : null}

          <h3 className="admin-detail-subheading">客户留言</h3>
          <div className="admin-detail-message">{text(inquiry.message)}</div>
        </section>

        <aside className="admin-panel admin-detail-section">
          <div className="admin-panel-headline">
            <div>
              <p className="eyebrow">来源归因</p>
              <h2>访问与营销来源</h2>
            </div>
          </div>
          <dl className="admin-detail-definition-list">
            <div><dt>来源页面</dt><dd>{sourcePath ? <a href={sourcePath} target="_blank" rel="noopener noreferrer">{sourcePath}</a> : "-"}</dd></div>
            <div><dt>页面地址</dt><dd>{pageUrl ? <a href={pageUrl} target="_blank" rel="noopener noreferrer">打开来源页</a> : "-"}</dd></div>
            <div><dt>首次来源</dt><dd>{touchSummary(attribution.firstTouch)}</dd></div>
            <div><dt>最近来源</dt><dd>{touchSummary(attribution.lastTouch)}</dd></div>
            <div><dt>本次会话</dt><dd>{touchSummary(attribution.sessionTouch)}</dd></div>
            <div><dt>记录状态</dt><dd>{detail.storageMode === "database" ? "已保存" : "暂不可用"}</dd></div>
          </dl>
        </aside>
      </div>

      <section className="admin-panel admin-detail-section admin-detail-history-section">
        <div className="admin-panel-headline">
          <div>
            <p className="eyebrow">访问行为</p>
            <h2>客户访客浏览记录</h2>
            <p>显示提交前 90 天至提交后 30 天内，由同一访客或同一会话标识直接关联的事件；不通过 IP、邮箱或推测方式合并客户。</p>
          </div>
          <span className="admin-result-count">{visitorHistory.events.length} 条事件</span>
        </div>
        <VisitorHistory visitorHistory={visitorHistory} events={historyEvents} />
        {visitorHistory.events.length > HISTORY_PAGE_SIZE ? <nav className="admin-pagination" aria-label="客户访问记录分页">
          <span>共 {visitorHistory.events.length} 条，每页 {HISTORY_PAGE_SIZE} 条</span>
          {historyPage > 1 ? <Link href={`?historyPage=${historyPage - 1}`}>上一页</Link> : <span>上一页</span>}
          <span>第 {historyPage} / {historyTotalPages} 页</span>
          {historyPage < historyTotalPages ? <Link href={`?historyPage=${historyPage + 1}`}>下一页</Link> : <span>下一页</span>}
        </nav> : null}
      </section>
    </div>
  );
}
