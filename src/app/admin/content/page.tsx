import { hasCmsConnection } from "@/lib/base44-transport";
import CmsUnavailable from "@/components/admin/CmsUnavailable";
import { notFound, redirect } from "next/navigation";
import AdminContentEditor from "@/components/admin/AdminContentEditor";
import { getAuthSession } from "@/lib/auth/casdoor";
import {
  getCmsEditorPage,
  listCmsEditorPages,
} from "@/lib/services/cms-editor";

export const dynamic = "force-dynamic";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const session = await getAuthSession();
  const params = await searchParams;
  if (!session) {
    const query = new URLSearchParams();
    if (typeof params.slug === "string") query.set("slug", params.slug);
    const returnTo = `/admin/content${query.size ? "?" + query : ""}`;
    redirect(`/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
  }
  if (session.user.role !== "admin") notFound();

  if (Array.isArray(params.slug)) notFound();
  const slug = params.slug?.replace(/^\/+|\/+$/g, "") || "home";
  if (!hasCmsConnection()) return <CmsUnavailable />;
  const data = await Promise.all([
    getCmsEditorPage(slug),
    listCmsEditorPages(),
  ]).catch(() => null);
  if (!data) return <CmsUnavailable />;
  const [page, pages] = data;

  if (!page) notFound();

  return (
    <AdminContentEditor
      initialPage={page}
      pages={pages.map((record) => ({
        id: record.id,
        slug: record.slug,
        title: record.title,
        locale: record.locale,
        status: record.status,
        seo_score: record.seo_score,
        updated_date: record.updated_date,
      }))}
    />
  );
}
