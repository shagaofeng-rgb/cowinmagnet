"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BarList, CsvExportButton, LineTrendChart, MetricCard, TrendChart } from "@/components/admin/AdminWidgets";
import { displayAdminLabel } from "@/lib/adminDisplayLabels";

const refreshMs = 10 * 60 * 1000;
const defaultPageSize = 20;
const pageSizeOptions = [10, 20, 50, 100];
const countryNameZh = {
  US: "美国",
  GB: "英国",
  UK: "英国",
  CN: "中国",
  ZA: "南非",
  GM: "冈比亚",
  ET: "埃塞俄比亚",
  DE: "德国",
  FR: "法国",
  ES: "西班牙",
  PT: "葡萄牙",
  RU: "俄罗斯",
  RS: "塞尔维亚",
  AE: "阿联酋",
  SA: "沙特阿拉伯",
  IN: "印度",
  ID: "印度尼西亚",
  MY: "马来西亚",
  TH: "泰国",
  VN: "越南",
  PH: "菲律宾",
  SG: "新加坡",
  JP: "日本",
  KR: "韩国",
  AU: "澳大利亚",
  NZ: "新西兰",
  CA: "加拿大",
  MX: "墨西哥",
  BR: "巴西",
  AR: "阿根廷",
  CL: "智利",
  PE: "秘鲁",
  CO: "哥伦比亚",
  TR: "土耳其",
  IT: "意大利",
  NL: "荷兰",
  BE: "比利时",
  PL: "波兰",
  SE: "瑞典",
  NO: "挪威",
  FI: "芬兰",
  DK: "丹麦",
  IE: "爱尔兰",
  CH: "瑞士",
  AT: "奥地利",
  CZ: "捷克",
  HU: "匈牙利",
  RO: "罗马尼亚",
  GR: "希腊",
  UA: "乌克兰",
  IL: "以色列",
  EG: "埃及",
  NG: "尼日利亚",
  KE: "肯尼亚",
  MA: "摩洛哥",
  DZ: "阿尔及利亚",
  PK: "巴基斯坦",
  BD: "孟加拉国",
  LK: "斯里兰卡",
  IR: "伊朗",
  IQ: "伊拉克",
  QA: "卡塔尔",
  KW: "科威特",
  OM: "阿曼"
};

// Skip background work. On return, catch up once only if an update was due.
function pollWhileVisible(run, intervalMs) {
  let timer;
  let due = Date.now() + intervalMs;
  function syncVisibility() {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
    if (document.visibilityState !== "visible") return;
    const now = Date.now();
    if (now >= due) {
      due = now + intervalMs;
      run();
    }
    timer = window.setTimeout(syncVisibility, due - now);
  }

  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
  return () => {
    if (timer !== undefined) window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", syncVisibility);
  };
}

function useLiveAnalytics(initialData) {
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [data, setData] = useState(initialData);
  const [state, setState] = useState({
    loading: false,
    error: "",
    syncedAt: initialData?.generatedAt ? formatBeijingDateTime(initialData.generatedAt) : "",
    stale: initialData?.cache?.status === "persistent-stale"
  });

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        setState((current) => ({ ...current, loading: true, error: "" }));
        const response = await fetch(`/api/admin/analytics${search ? `?${search}` : ""}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Failed to refresh analytics data");
        const nextData = await response.json();
        if (!active) return;
        setData(nextData);
        setState({
          loading: false,
          error: "",
          syncedAt: nextData.generatedAt ? formatBeijingDateTime(nextData.generatedAt) : "",
          stale: nextData.cache?.status === "persistent-stale"
        });
      } catch {
        if (!active) return;
        setState((current) => ({ ...current, loading: false, error: "实时刷新失败，页面仍显示上一次成功数据。" }));
      }
    }

    const stop = pollWhileVisible(refresh, refreshMs);
    return () => {
      active = false;
      stop();
    };
  }, [search]);

  return { data: data || {}, state };
}

function useLiveContentStats(initialStats) {
  const [stats, setStats] = useState(initialStats);

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const response = await fetch("/api/admin/content/summary", { cache: "no-store" });
        if (!response.ok) return;
        const nextStats = await response.json();
        if (active) setStats(nextStats);
      } catch {
        // Keep the last successful content snapshot visible.
      }
    }

    if (document.visibilityState === "visible") refresh();
    const stop = pollWhileVisible(refresh, refreshMs);
    return () => {
      active = false;
      stop();
    };
  }, []);

  return stats || {};
}

function LiveSyncNote({ state }) {
  return (
    <div className={`admin-live-note ${state.error || state.stale ? "error" : ""}`}>
      <span>{state.loading ? "正在更新数据..." : state.stale ? "数据更新延迟" : "数据已更新"}</span>
      <small>
        {state.error ||
          `数据生成时间：${state.syncedAt || "暂不可用"}（北京时间）${state.stale ? "；正在等待下一次同步" : ""}`}
      </small>
    </div>
  );
}

function contentMetric(value) {
  return value == null ? "—" : Number(value).toLocaleString();
}

function analyticsMetric(value, available, suffix = "") {
  return available && value != null ? `${Number(value || 0).toLocaleString()}${suffix}` : "—";
}

function DataAvailability({ storageMode }) {
  if (storageMode === "database") return null;
  return <section className="admin-alert warning"><strong>数据暂不可用</strong><span>请稍后刷新页面。</span></section>;
}

function formatBeijingDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(date);
}

function list(rows) {
  return Array.isArray(rows) ? rows : [];
}

function displayCountry(country) {
  const value = String(country || "").trim();
  if (!value || value.toLowerCase() === "unknown") return "未知";
  const code = value.toUpperCase();
  return countryNameZh[code] || value;
}

function displayText(value) {
  const text = String(value || "").trim();
  return text || "-";
}

function displayShare(count, total) {
  if (!total) return "—";
  const percent = (Number(count || 0) / total) * 100;
  if (percent > 0 && percent < 0.1) return "<0.1%";
  return `${percent.toFixed(1)}%`;
}

function displayCountryRows(rows) {
  return list(rows).map((row) => ({
    ...row,
    displayLabel: displayCountry(row.label || row.country || row.title)
  }));
}

function customerNumber(value) {
  return value ? `C${String(value).padStart(5, "0")}` : "-";
}

function customerType(item) {
  return item.visitDayNumber === 1 ? "新客户" : "老客户";
}

function visitDay(item) {
  return `第 ${item.visitDayNumber || 1} 次访问日`;
}

function searchableText(...values) {
  return values.map((value) => String(value || "").toLowerCase()).join(" ");
}

function PageSizeSelect({ pageSize, onChange }) {
  return (
    <label className="admin-page-size">
      每页
      <select value={pageSize} onChange={(event) => onChange(Number(event.target.value))}>
        {pageSizeOptions.map((option) => (
          <option value={option} key={option}>{option} 条</option>
        ))}
      </select>
    </label>
  );
}

function PaginationControls({ page, totalPages, totalRows, pageSize, setPage, setPageSize }) {
  return (
    <div className="admin-pagination">
      <span>共 {totalRows} 条</span>
      <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />
      <button type="button" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>上一页</button>
      <span>第 {page} / {totalPages} 页</span>
      <button type="button" onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages}>下一页</button>
    </div>
  );
}

function usePagedRows(rows, filteredRows) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  function changePage(nextPage) {
    setPage(Math.min(Math.max(1, nextPage), totalPages));
  }

  function changePageSize(nextPageSize) {
    setPageSize(pageSizeOptions.includes(nextPageSize) ? nextPageSize : defaultPageSize);
    setPage(1);
  }

  function resetPage() {
    setPage(1);
  }

  return {
    page: safePage,
    pageSize,
    totalPages,
    pageRows,
    totalRows: filteredRows.length,
    setPage: changePage,
    setPageSize: changePageSize,
    resetPage
  };
}

export function AdminOverviewRealtime({ initialData, contentStats }) {
  const { data, state } = useLiveAnalytics(initialData);
  const liveContentStats = useLiveContentStats(contentStats);
  const { overview = {}, traffic = {}, pages = [], searchConsole = {}, storageMode } = data;
  const recentVisitors = list(data.customerProfiles?.length ? data.customerProfiles : data.visitors).slice(0, 5);
  const channels = list(traffic.channels);
  const channelTotal = Number(overview.pageViews || 0);
  const analyticsAvailable = storageMode === "database";

  return (
    <>
      <LiveSyncNote state={state} />
      <DataAvailability storageMode={storageMode} />

      <section className="admin-grid four admin-overview-metrics">
        <MetricCard label="页面浏览量" value={analyticsMetric(overview.pageViews, analyticsAvailable)} note="PV" />
        <MetricCard label="独立访客" value={analyticsMetric(overview.uniqueVisitors, analyticsAvailable)} note="UV" />
        <MetricCard label="访问会话" value={analyticsMetric(overview.sessions, analyticsAvailable)} note="有效访问" />
        <MetricCard label="询盘提交" value={analyticsMetric(overview.inquiries, analyticsAvailable)} note="已保存询盘" />
      </section>

      <section className="admin-grid two admin-overview-core">
        <article className="admin-panel">
          <h2>访问趋势</h2>
          <LineTrendChart rows={Number(data.rangeDays) === 1 ? list(traffic.hourlySeries) : list(traffic.series)} />
        </article>
        <article className="admin-panel">
          <div className="admin-panel-headline"><h2>流量来源</h2><Link href="/admin/analytics" className="admin-inline-link">查看全部</Link></div>
          {channels.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table admin-source-table">
                <thead><tr><th>来源渠道</th><th>访问次数</th><th>占比</th></tr></thead>
                <tbody>{channels.map((row, index) => {
                  const count = Number(row.value || row.count || row.pv || 0);
                  return <tr key={`${row.label || row.title || "channel"}-${index}`}><td>{displayAdminLabel(row.label || row.title || row.channel)}</td><td>{count.toLocaleString()}</td><td>{displayShare(count, channelTotal)}</td></tr>;
                })}</tbody>
              </table>
            </div>
          ) : <div className="admin-empty compact">当前时间范围内暂无来源数据。</div>}
        </article>
      </section>

      <section className="admin-panel admin-overview-recent">
        <div className="admin-panel-headline"><h2>最近访客</h2><Link href="/admin/visitors" className="admin-inline-link">查看全部</Link></div>
        {recentVisitors.length ? <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>访问时间</th><th>客户编号</th><th>来源渠道</th><th>访问页面</th><th>地区</th><th>详情</th></tr></thead>
          <tbody>{recentVisitors.map((visitor, index) => <tr key={`${visitor.visitorId || "visitor"}-${index}`}>
            <td>{formatBeijingDateTime(visitor.lastSeenAt || visitor.timestamp)}</td>
            <td>{customerNumber(visitor.customerNumber)}</td>
            <td>{displayAdminLabel(visitor.channel)}</td>
            <td>{displayText(visitor.latestPage || visitor.page)}</td>
            <td>{displayCountry(visitor.country)}</td>
            <td>{visitor.visitorId ? <Link href={`/admin/visitors/${encodeURIComponent(visitor.visitorId)}`} className="admin-inline-link">访问详情</Link> : "—"}</td>
          </tr>)}</tbody>
        </table></div> : <div className="admin-empty compact">当前时间范围内暂无访客记录。</div>}
      </section>

      <details className="admin-overview-details">
        <summary>更多运营数据</summary>
        <section className="admin-grid four">
          <MetricCard label="前台产品" value={contentMetric(liveContentStats.products)} note="已发布内容" />
          <MetricCard label="Blog 文章" value={contentMetric(liveContentStats.blogPosts)} note="已发布内容" />
          <MetricCard label="新闻文章" value={contentMetric(liveContentStats.newsPosts)} note="已发布内容" />
          <MetricCard label="应用场景" value={contentMetric(liveContentStats.applications)} note="行业应用" />
        </section>
      <section className="admin-grid two">
        <article className="admin-panel">
          <p className="eyebrow">来源平台</p>
          <h2>搜索 / 社媒 / 推荐 / 直接访问</h2>
          <BarList rows={list(traffic.sourcePlatforms)} />
        </article>
        <article className="admin-panel">
          <p className="eyebrow">热门页面</p>
          <h2>页面表现排行</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>页面</th><th>浏览</th><th>平均停留</th></tr>
              </thead>
              <tbody>
                {list(pages).slice(0, 8).map((page) => (
                  <tr key={page.page}>
                    <td>{page.title}</td>
                    <td>{page.views}</td>
                    <td>{page.avgDuration == null ? "—" : page.avgDuration + "s"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="admin-grid two">
        <article className="admin-panel">
          <p className="eyebrow">SEO 快照</p>
          <h2>Google Search Console</h2>
          <div className="admin-mini-metrics">
            <MetricCard label="点击量" value={analyticsMetric(searchConsole.overview?.clicks, searchConsole.configured)} note="GSC" />
            <MetricCard label="曝光量" value={analyticsMetric(searchConsole.overview?.impressions, searchConsole.configured)} note="GSC" />
            <MetricCard label="点击率" value={analyticsMetric(searchConsole.overview?.ctr, searchConsole.configured, "%")} note="平均值" />
            <MetricCard label="排名位置" value={analyticsMetric(searchConsole.overview?.position, searchConsole.configured)} note="平均值" />
          </div>
          {!searchConsole.configured ? <p className="admin-muted">搜索数据正在准备中。</p> : null}
        </article>
      </section>
      </details>
    </>
  );
}

export function AdminTrafficRealtime({ initialData }) {
  const { data, state } = useLiveAnalytics(initialData);
  const { overview = {}, traffic = {}, acquisition = {}, storageMode } = data;
  const analyticsAvailable = storageMode === "database";
  const sessionRows = list(acquisition.session).slice(0, 12);
  const campaignRows = list(acquisition.campaigns).slice(0, 12);

  return (
    <>
      <LiveSyncNote state={state} />
      <DataAvailability storageMode={storageMode} />
      <section className="admin-grid four">
        <MetricCard label="平均停留" value={analyticsMetric(overview.avgDuration, analyticsAvailable, "s")} note="页面参与度" />
        <MetricCard label="跳出率" value={analyticsMetric(overview.bounceRate, analyticsAvailable, "%")} note="估算值" />
        <MetricCard label="国家地区" value={analyticsMetric(list(traffic.countries).length, analyticsAvailable)} note="活跃市场" />
        <MetricCard label="设备类型" value={analyticsMetric(list(traffic.devices).length, analyticsAvailable)} note="访问设备" />
      </section>
      <section className="admin-panel">
        <p className="eyebrow">每日趋势</p>
        <h2>每日浏览量变化</h2>
        <TrendChart rows={list(traffic.series)} />
      </section>
      <section className="admin-grid four admin-breakdown-grid">
        <article className="admin-panel"><p className="eyebrow">获客来源</p><h2>渠道分布</h2><BarList rows={list(traffic.channels)} /></article>
        <article className="admin-panel"><p className="eyebrow">来源平台</p><h2>搜索 / 社媒 / 推荐 / 直接访问</h2><BarList rows={list(traffic.sourcePlatforms)} /></article>
        <article className="admin-panel"><p className="eyebrow">目标市场</p><h2>国家 / 地区</h2><BarList rows={displayCountryRows(traffic.countries)} /></article>
        <article className="admin-panel"><p className="eyebrow">设备环境</p><h2>设备类型</h2><BarList rows={list(traffic.devices)} /></article>
      </section>
      <section className="admin-panel">
        <p className="eyebrow">营销归因</p>
        <h2>会话来源分析</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>来源</th><th>渠道</th><th>平台</th><th>活动</th><th>访客</th><th>会话</th><th>浏览量</th><th>线索</th><th>转化率</th><th>落地页</th></tr>
            </thead>
            <tbody>
              {sessionRows.map((row, index) => (
                <tr key={`${row.source}-${row.medium}-${row.campaign}-${index}`}>
                  <td>{displayText(row.source)}</td>
                  <td>{displayAdminLabel(row.channel || row.medium)}</td>
                  <td>{displayText(row.platform)}</td>
                  <td>{displayText(row.campaign || "-")}</td>
                  <td>{row.visitors}</td>
                  <td>{row.sessions}</td>
                  <td>{row.pageViews}</td>
                  <td>{row.leads}</td>
                  <td>{row.conversionRate}%</td>
                  <td>{displayText(row.landingPage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-panel">
        <p className="eyebrow">营销活动</p>
        <h2>UTM 活动表现</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>活动</th><th>来源</th><th>媒介</th><th>访客</th><th>会话</th><th>浏览量</th><th>线索</th><th>转化率</th></tr>
            </thead>
            <tbody>
              {campaignRows.length ? campaignRows.map((row, index) => (
                <tr key={`${row.utm_campaign}-${row.utm_source}-${index}`}>
                  <td>{displayText(row.utm_campaign)}</td>
                  <td>{displayText(row.utm_source)}</td>
                  <td>{displayText(row.utm_medium)}</td>
                  <td>{row.visitors}</td>
                  <td>{row.sessions}</td>
                  <td>{row.pageViews}</td>
                  <td>{row.leads}</td>
                  <td>{row.conversionRate}%</td>
                </tr>
              )) : (
                <tr><td colSpan="8">当前时间范围内暂无 UTM 活动数据。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function AdminVisitorsRealtime({ initialData }) {
  const { data, state } = useLiveAnalytics(initialData);
  const visitors = list(data.customerProfiles?.length ? data.customerProfiles : data.visitors);
  const [filters, setFilters] = useState({ keyword: "", country: "", source: "" });
  const filteredVisitors = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    const country = filters.country.trim().toLowerCase();
    const source = filters.source.trim().toLowerCase();

    return visitors.filter((visitor) => {
      const rowText = searchableText(
        customerNumber(visitor.customerNumber),
        visitor.country,
        visitor.device,
        visitor.browser,
        visitor.channel,
        visitor.sourcePlatform,
        visitor.sourceDetail,
        visitor.latestPage || visitor.page,
        customerType(visitor),
        visitDay(visitor)
      );
      if (keyword && !rowText.includes(keyword)) return false;
      if (country && String(visitor.country || "").toLowerCase() !== country) return false;
      if (
        source &&
        !searchableText(visitor.channel, visitor.sourcePlatform, visitor.sourceDetail).includes(source)
      ) {
        return false;
      }
      return true;
    });
  }, [visitors, filters]);
  const visitorPager = usePagedRows(visitors, filteredVisitors);
  const csvRows = useMemo(
    () =>
      filteredVisitors.map((item) => ({
        firstSeen: formatBeijingDateTime(item.firstSeenAt || item.timestamp),
        lastSeen: formatBeijingDateTime(item.lastSeenAt || item.timestamp),
        customerNumber: customerNumber(item.customerNumber),
        country: displayCountry(item.country),
        device: displayText(item.device),
        browser: displayText(item.browser),
        channel: displayText(item.channel),
        sourcePlatform: displayText(item.sourcePlatform),
        sourceDetail: displayText(item.sourceDetail),
        visits: item.visitCount || 1,
        sessions: item.sessionCount || 1,
        pages: item.pageCount || 1,
        page: item.latestPage || item.page,
        customerType: customerType(item),
        visitDay: visitDay(item),
        ip: item.ip || "-"
      })),
    [filteredVisitors]
  );
  const countryOptions = useMemo(
    () => [...new Set(visitors.map((visitor) => visitor.country).filter(Boolean))].sort(),
    [visitors]
  );

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    visitorPager.resetPage();
  }

  return (
    <>
      <LiveSyncNote state={state} />
      <DataAvailability storageMode={data.storageMode} />
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <p className="eyebrow">客户归属</p>
            <h2>客户访问档案</h2>
          </div>
          <CsvExportButton rows={csvRows} filename="cowin-visitors.csv" />
        </div>
        <div className="admin-filter-bar admin-filter-bar-compact">
          <input
            aria-label="筛选访客记录"
            value={filters.keyword}
            onChange={(event) => updateFilter("keyword", event.target.value)}
            placeholder="搜索客户编号、页面、来源"
          />
          <select aria-label="按国家筛选" value={filters.country} onChange={(event) => updateFilter("country", event.target.value)}>
            <option value="">全部国家</option>
            {countryOptions.map((country) => (
              <option value={country.toLowerCase()} key={country}>{displayCountry(country)}</option>
            ))}
          </select>
          <input
            aria-label="按来源筛选"
            value={filters.source}
            onChange={(event) => updateFilter("source", event.target.value)}
            placeholder="来源 / 平台"
          />
          <button type="button" onClick={() => { setFilters({ keyword: "", country: "", source: "" }); visitorPager.resetPage(); }}>清空</button>
        </div>
        {visitorPager.pageRows.length ? (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>最近访问</th><th>客户编号</th><th>国家</th><th>设备</th><th>来源</th><th>访问次数</th><th>会话</th><th>页面</th><th>客户标签</th><th>详情</th>
                  </tr>
                </thead>
                <tbody>
                  {visitorPager.pageRows.map((visitor, index) => (
                    <tr key={`${visitor.visitorId}-${visitor.sessionId || ""}-${index}`}>
                      <td>{formatBeijingDateTime(visitor.lastSeenAt || visitor.timestamp)}</td>
                      <td>{customerNumber(visitor.customerNumber)}</td>
                      <td>{displayCountry(visitor.country)}</td>
                      <td>{displayText(visitor.device)}</td>
                      <td>{displayAdminLabel(visitor.channel)}</td>
                      <td>{visitor.visitCount || 1}</td>
                      <td>{visitor.sessionCount || 1}</td>
                      <td>{visitor.pageCount || 1}</td>
                      <td><span className={`admin-customer-tag ${visitor.visitDayNumber === 1 ? "new" : "returning"}`}>{customerType(visitor)}</span></td>
                      <td><a className="admin-detail-link" href={`/admin/visitors/${encodeURIComponent(visitor.visitorId)}`}>访问详情</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls {...visitorPager} />
          </>
        ) : (
          <div className="admin-empty">没有符合当前筛选条件的访客记录。</div>
        )}
      </section>
    </>
  );
}

export function AdminPagesRealtime({ initialData }) {
  const { data, state } = useLiveAnalytics(initialData);
  const pages = list(data.pages);
  const landingJourneys = list(data.landingJourneys);
  const [pageFilters, setPageFilters] = useState({ keyword: "" });
  const [journeyFilters, setJourneyFilters] = useState({ keyword: "", country: "", source: "" });
  const totalViews = pages.reduce((sum, page) => sum + Number(page.views || 0), 0);
  const pageKeyword = pageFilters.keyword.trim().toLowerCase();
  const filteredPages = pages.filter((page) => {
    if (!pageKeyword) return true;
    return searchableText(page.title, page.page, page.views, page.visitors, page.conversionRate).includes(pageKeyword);
  });
  const pagePager = usePagedRows(pages, filteredPages);
  const filteredLandingJourneys = useMemo(() => {
    const keyword = journeyFilters.keyword.trim().toLowerCase();
    const country = journeyFilters.country.trim().toLowerCase();
    const source = journeyFilters.source.trim().toLowerCase();

    return landingJourneys.filter((item) => {
      const rowText = searchableText(
        formatBeijingDateTime(item.timestamp),
        customerNumber(item.customerNumber),
        customerType(item),
        visitDay(item),
        item.pageTitle,
        item.page,
        item.previousPage,
        item.channel,
        item.sourcePlatform,
        item.sourceDetail,
        item.country,
        item.device,
        item.visitorId
      );
      if (keyword && !rowText.includes(keyword)) return false;
      if (country && String(item.country || "").toLowerCase() !== country) return false;
      if (source && !searchableText(item.channel, item.sourcePlatform, item.sourceDetail).includes(source)) return false;
      return true;
    });
  }, [landingJourneys, journeyFilters]);
  const landingPager = usePagedRows(landingJourneys, filteredLandingJourneys);
  const landingCsvRows = useMemo(
    () =>
      filteredLandingJourneys.map((item) => ({
        time: formatBeijingDateTime(item.timestamp),
        customerNumber: customerNumber(item.customerNumber),
        customerType: customerType(item),
        visitDay: visitDay(item),
        currentPage: item.pageTitle || item.page,
        previousPage: item.previousPage,
        channel: displayText(item.channel),
        sourcePlatform: displayText(item.sourcePlatform),
        country: displayCountry(item.country),
        device: displayText(item.device),
        visitorId: item.visitorId || "-"
      })),
    [filteredLandingJourneys]
  );
  const landingCountryOptions = useMemo(
    () => [...new Set(landingJourneys.map((item) => item.country).filter(Boolean))].sort(),
    [landingJourneys]
  );

  function updatePageFilter(value) {
    setPageFilters({ keyword: value });
    pagePager.resetPage();
  }

  function updateJourneyFilter(key, value) {
    setJourneyFilters((current) => ({ ...current, [key]: value }));
    landingPager.resetPage();
  }

  return (
    <>
      <LiveSyncNote state={state} />
      <section className="admin-grid four">
        <MetricCard label="追踪页面" value={pages.length} note="活跃 URL" />
        <MetricCard label="总浏览量" value={totalViews.toLocaleString()} note="所有页面" />
        <MetricCard label="最佳页面" value={pages[0]?.views || 0} note={pages[0]?.title || "暂无数据"} />
        <MetricCard label="转化率" value={`${pages[0]?.conversionRate || 0}%`} note="热门页面" />
      </section>
      <section className="admin-panel">
        <div className="admin-panel-headline">
          <div>
            <p className="eyebrow">页面筛选</p>
            <h2>落地页数据表现</h2>
            <p>默认每页 10 条，可搜索页面标题、URL，并切换每页 20 或 50 条。</p>
          </div>
          <span className="admin-result-count">{filteredPages.length} / {pages.length} 条</span>
        </div>
        <div className="admin-filter-bar admin-filter-bar-compact">
          <input
            aria-label="筛选页面表现"
            value={pageFilters.keyword}
            onChange={(event) => updatePageFilter(event.target.value)}
            placeholder="搜索页面标题或 URL"
          />
          <button type="button" onClick={() => updatePageFilter("")}>清空</button>
        </div>
        {pagePager.pageRows.length ? (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>页面</th><th>URL</th><th>浏览</th><th>访客</th><th>平均停留</th><th>询盘率</th></tr></thead>
                <tbody>
                  {pagePager.pageRows.map((page) => (
                    <tr key={page.page}><td>{page.title}</td><td>{page.page}</td><td>{page.views}</td><td>{page.visitors}</td><td>{page.avgDuration == null ? "—" : page.avgDuration + "s"}</td><td>{page.conversionRate}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls {...pagePager} />
          </>
        ) : (
          <div className="admin-empty">没有符合当前筛选条件的页面数据。</div>
        )}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-headline">
          <div>
            <p className="eyebrow">行为轨迹标签</p>
            <h2>新老客户与访问日次数</h2>
            <p>同一访客在同一天多次浏览只算第 1 个访问日；隔天再次访问才累计为第 2 次访问日。</p>
          </div>
          <div className="admin-panel-actions">
            <span className="admin-result-count">{filteredLandingJourneys.length} / {landingJourneys.length} 条</span>
            <CsvExportButton rows={landingCsvRows} filename="cowin-landing-journeys.csv" />
          </div>
        </div>
        <div className="admin-filter-bar admin-filter-bar-compact">
          <input
            aria-label="筛选访问明细"
            value={journeyFilters.keyword}
            onChange={(event) => updateJourneyFilter("keyword", event.target.value)}
            placeholder="搜索客户编号、页面、访客ID"
          />
          <select aria-label="按国家筛选访问明细" value={journeyFilters.country} onChange={(event) => updateJourneyFilter("country", event.target.value)}>
            <option value="">全部国家</option>
            {landingCountryOptions.map((country) => (
              <option value={country.toLowerCase()} key={country}>{displayCountry(country)}</option>
            ))}
          </select>
          <input
            aria-label="按来源筛选访问明细"
            value={journeyFilters.source}
            onChange={(event) => updateJourneyFilter("source", event.target.value)}
            placeholder="来源 / 平台"
          />
          <button type="button" onClick={() => { setJourneyFilters({ keyword: "", country: "", source: "" }); landingPager.resetPage(); }}>清空</button>
        </div>
        {landingPager.pageRows.length ? (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>时间</th><th>客户编号</th><th>客户标签</th><th>访问日</th><th>当前页面</th><th>上一页</th><th>来源</th><th>来源平台</th><th>国家</th><th>设备</th><th>访客ID</th></tr></thead>
                <tbody>
                  {landingPager.pageRows.map((item, index) => (
                    <tr key={`${item.visitorId}-${item.timestamp}-${index}`}>
                      <td>{formatBeijingDateTime(item.timestamp)}</td>
                      <td>{customerNumber(item.customerNumber)}</td>
                      <td><span className={`admin-customer-tag ${item.visitDayNumber === 1 ? "new" : "returning"}`}>{customerType(item)}</span></td>
                      <td>{visitDay(item)}</td>
                      <td>{item.pageTitle}</td>
                      <td>{item.previousPage}</td>
                      <td>{displayAdminLabel(item.channel)}</td>
                      <td>{displayText(item.sourcePlatform)}</td>
                      <td>{displayCountry(item.country)}</td>
                      <td>{displayText(item.device)}</td>
                      <td>{item.visitorId?.slice(0, 16)}...</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls {...landingPager} />
          </>
        ) : (
          <div className="admin-empty">没有符合当前筛选条件的访问明细。</div>
        )}
      </section>
    </>
  );
}

export function AdminJourneysRealtime({ initialData }) {
  const { data, state } = useLiveAnalytics(initialData);
  const journeys = list(data.journeys);
  const [filters, setFilters] = useState({ keyword: "", from: "", to: "" });
  const filteredJourneys = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    const from = filters.from.trim().toLowerCase();
    const to = filters.to.trim().toLowerCase();

    return journeys.filter((item) => {
      const route = String(item.route || "");
      const [routeFrom = "", routeTo = ""] = route.split(" -> ");
      const routeText = route.toLowerCase();
      if (keyword && !routeText.includes(keyword)) return false;
      if (from && !routeFrom.toLowerCase().includes(from)) return false;
      if (to && !routeTo.toLowerCase().includes(to)) return false;
      return true;
    });
  }, [journeys, filters]);
  const journeyPager = usePagedRows(journeys, filteredJourneys);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    journeyPager.resetPage();
  }

  function clearFilters() {
    setFilters({ keyword: "", from: "", to: "" });
    journeyPager.resetPage();
  }

  return (
    <>
      <LiveSyncNote state={state} />
      <section className="admin-panel">
        {journeys.length ? (
          <>
            <div className="admin-panel-headline">
              <div>
                <p className="eyebrow">路径筛选</p>
                <h2>访问路径明细</h2>
                <p>默认每页 10 条，可按完整路径、来源页或目标页快速筛选，并切换 20 或 50 条每页。</p>
              </div>
              <span className="admin-result-count">{filteredJourneys.length} / {journeys.length} 条</span>
            </div>
            <div className="admin-filter-bar admin-filter-bar-journeys">
              <input
                aria-label="按完整路径筛选"
                value={filters.keyword}
                onChange={(event) => updateFilter("keyword", event.target.value)}
                placeholder="搜索完整路径，例如 products 或 contact"
              />
              <input
                aria-label="按来源页面筛选"
                value={filters.from}
                onChange={(event) => updateFilter("from", event.target.value)}
                placeholder="来源页"
              />
              <input
                aria-label="按目标页面筛选"
                value={filters.to}
                onChange={(event) => updateFilter("to", event.target.value)}
                placeholder="目标页"
              />
              <button type="button" onClick={clearFilters}>清空</button>
            </div>
            {journeyPager.pageRows.length ? (
              <>
                <BarList rows={journeyPager.pageRows.map((item) => ({ label: item.route, value: item.value }))} />
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr><th>来源页面</th><th>目标页面</th><th>次数</th></tr>
                    </thead>
                    <tbody>
                      {journeyPager.pageRows.map((item) => {
                        const [from = "-", to = "-"] = String(item.route || "").split(" -> ");
                        return (
                          <tr key={item.route}>
                            <td>{from}</td>
                            <td>{to}</td>
                            <td>{item.value}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationControls {...journeyPager} />
              </>
            ) : (
              <div className="admin-empty">没有符合当前筛选条件的访问路径。</div>
            )}
          </>
        ) : (
          <div className="admin-empty">当访客在同一个会话中浏览多个页面后，这里会自动生成访问路径数据。</div>
        )}
      </section>
    </>
  );
}
