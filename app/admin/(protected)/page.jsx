import { requireAdminSession } from "@/lib/adminAuth";
import AdminDateRangeFilter from "@/components/admin/AdminDateRangeFilter";
import { AdminOverviewRealtime } from "@/components/admin/AdminRealtimePanels";
import { applications } from "@/data/applications";
import { getAdminDateRange } from "@/lib/adminDateRange";
import { getAnalyticsSnapshot } from "@/lib/analyticsStore";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "数据总览 | Cowinmagnet 后台"
};

export default async function AdminOverviewPage({ searchParams }) {
  await requireAdminSession();
  const range = getAdminDateRange(await searchParams);
  const rangeKey = `${range.preset}:${range.startInput}:${range.endInput}`;
  const data = await getAnalyticsSnapshot(range).catch(() => ({
    storageMode: "unavailable", generatedAt: null
  }));

  return (
    <div className="admin-page admin-overview">
      <header className="admin-page-head">
        <div>
          <p className="eyebrow">数据总览</p>
          <h1>分析画布</h1>
          <p>从流量趋势、来源渠道到用户行为，全面洞察网站表现，助力市场策略优化。</p>
        </div>
        <AdminDateRangeFilter key={rangeKey} range={range} />
      </header>

      <AdminOverviewRealtime
        key={rangeKey}
        initialData={data}
        contentStats={{ applications: applications.length }}
      />
    </div>
  );
}
