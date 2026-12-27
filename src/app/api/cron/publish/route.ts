import { sendToBridge } from "@/lib/base44-transport";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret === "[SENSITIVE]" || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  try {
    const response = await sendToBridge({}, "publishScheduledPosts");
    return new Response(null, { status: response.status === 204 ? 204 : 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
