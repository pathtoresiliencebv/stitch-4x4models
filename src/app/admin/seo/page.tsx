import { hasCmsConnection } from "@/lib/base44-transport";
import CmsUnavailable from "@/components/admin/CmsUnavailable";
import { notFound, redirect } from "next/navigation";
import AdminSeoManager from "@/components/admin/AdminSeoManager";
import { getAuthSession } from "@/lib/auth/casdoor";
import { base44List } from "@/lib/base44-api";
import type {
  SearchConsoleQuery,
  SearchConsoleSnapshot,
  SeoAuditIssue,
  SeoTask,
  WebsitePage,
} from "@/types/base44";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const session = await getAuthSession();
  if (!session) redirect("/api/auth/login?returnTo=/admin/seo");
  if (session.user.role !== "admin") notFound();

  if (!hasCmsConnection()) return <CmsUnavailable />;
  const data = await Promise.all([
    base44List<WebsitePage & { updated_date?: string }>("WebsitePage", {
      limit: 500,
      sort_by: "slug",
    }),
    base44List<SeoTask>("SeoTask", {
      limit: 500,
      sort_by: "-created_date",
    }),
    base44List<SeoAuditIssue>("SeoAuditIssue", {
      limit: 500,
      sort_by: "-created_date",
    }),
    base44List<SearchConsoleSnapshot>("SearchConsoleSnapshot", {
      limit: 20,
      sort_by: "-synced_at",
    }),
  ]).catch(() => null);
  if (!data) return <CmsUnavailable />;
  const [pages, tasks, issues, snapshots] = data;
  const snapshot = snapshots.records[0];
  const queries = snapshot ? await base44List<SearchConsoleQuery>("SearchConsoleQuery", {
    q: {
      site_url: snapshot.site_url,
      period_start: snapshot.period_start,
      period_end: snapshot.period_end,
    },
    limit: 500,
    sort_by: "-opportunity_score",
  }).catch(() => null) : { records: [] };
  if (!queries) return <CmsUnavailable />;

  return (
    <AdminSeoManager
      initialPages={pages.records}
      initialTasks={tasks.records}
      initialIssues={issues.records}
      initialSnapshot={snapshots.records[0] || null}
      initialQueries={queries.records}
    />
  );
}
