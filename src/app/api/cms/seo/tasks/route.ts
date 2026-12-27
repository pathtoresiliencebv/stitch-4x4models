import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth/admin-api";
import { base44Fetch, base44List } from "@/lib/base44-api";
import type { SeoAuditIssue, SeoTask } from "@/types/base44";

type Mutation = {
  entity?: string;
  id?: string;
  status?: string;
  scheduled_date?: string;
};

function validateMutation(body: Mutation | null) {
  if (!body || typeof body.id !== "string" || !/^[a-f0-9]{24}$/i.test(body.id) ||
      (body.entity !== "SeoTask" && body.entity !== "SeoAuditIssue")) {
    return "Invalid SEO mutation";
  }
  const allowed = body.entity === "SeoTask"
    ? ["todo", "in_progress", "ready", "scheduled", "done"]
    : ["open", "in_progress", "fixed", "ignored"];
  if (!body.status || !allowed.includes(body.status)) return "Unsupported SEO status";
  if (body.status === "scheduled" && !(Date.parse(body.scheduled_date || "") > Date.now())) {
    return "Kies een tijdstip in de toekomst.";
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.response) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const error = validateMutation(body);
    if (error) return NextResponse.json({ error }, { status: 400 });

    if (body.entity === "SeoTask" && body.expected) {
      const current = await base44Fetch<SeoTask>(`/entities/SeoTask/${body.id}`);
      if (current.status !== body.expected.status || (current.scheduled_date || null) !== body.expected.time) {
        return NextResponse.json({ error: "De planning is gewijzigd. Vernieuw de pagina." }, { status: 409 });
      }
    }
    const payload = body.entity === "SeoTask"
      ? {
          status: body.status,
          scheduled_date: body.status === "scheduled" ? body.scheduled_date : null,
          due_date: body.due_date || undefined,
        }
      : { status: body.status };
    const record = await base44Fetch<SeoTask | SeoAuditIssue>(`/entities/${body.entity}/${body.id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    revalidatePath("/admin");
    revalidatePath("/admin/seo");
    return NextResponse.json({ ok: true, record });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "SEO update failed",
    }, { status: 500 });
  }
}

export async function GET() {
  const auth = await requireAdminApiSession();
  if (auth.response) return auth.response;

  const [tasks, issues] = await Promise.all([
    base44List<SeoTask>("SeoTask", { limit: 500, sort_by: "-created_date" }),
    base44List<SeoAuditIssue>("SeoAuditIssue", { limit: 500, sort_by: "-created_date" }),
  ]);
  return NextResponse.json({ tasks: tasks.records, issues: issues.records });
}
