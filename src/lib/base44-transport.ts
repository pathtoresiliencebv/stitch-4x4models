import "server-only";

const appOrigin = "https://stimulating-growth-suite-ai.base44.app";
export const appId = "699871557dfcaafa02868052";

export function bridgeSecret() {
  const key = process.env.VERCEL_CMS_SECRET?.trim();
  return key && key !== "[SENSITIVE]" ? key : undefined;
}

export function hasCmsConnection() {
  const key = process.env.BASE44_API_KEY;
  return Boolean(bridgeSecret() || (key && key !== "[SENSITIVE]"));
}

export function sendToBridge(payload: object | FormData, action: "vercelCms" | "publishScheduledPosts" = "vercelCms") {
  const secret = bridgeSecret();
  if (!secret) throw new Error("CMS bridge is not configured");
  const headers = new Headers({ "x-cms-secret": secret });
  const form = payload instanceof FormData;
  if (!form) headers.set("Content-Type", "application/json");
  return fetch(`${appOrigin}/api/functions/${action}`, {
    method: "POST",
    headers,
    body: form ? payload : JSON.stringify(payload),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
}

export function requestEntity(endpoint: string, options: RequestInit = {}) {
  const match = /^\/entities\/([A-Za-z]+)(?:\/([a-f0-9]{24}))?(?:\?([^#]*))?$/.exec(endpoint);
  if (!match) throw new Error("Invalid CMS entity path");
  if (bridgeSecret()) {
    const [, entity, id, query] = match;
    const params = new URLSearchParams(query);
    return sendToBridge({
      entity, id,
      method: options.method || "GET",
      filter: JSON.parse(params.get("q") || "{}"),
      sort: params.get("sort_by") || undefined,
      limit: Number(params.get("limit") || 100),
      skip: Number(params.get("skip") || 0),
      data: typeof options.body === "string" ? JSON.parse(options.body) : undefined,
    });
  }
  const key = process.env.BASE44_API_KEY;
  if (!key || key === "[SENSITIVE]") throw new Error("CMS is not configured");
  const base = process.env.NEXT_PUBLIC_BASE44_API_URL || `${appOrigin}/api`;
  return fetch(`${base}${endpoint}`, {
    ...options,
    headers: { "Content-Type": "application/json", api_key: key, ...options.headers },
    cache: "no-store",
    redirect: "error",
  });
}
