import { base44Fetch, normalizeListResponse } from "./base44-api";
import "server-only";

export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_BASE44_API_URL || 'https://base44.app/api/apps/699871557dfcaafa02868052',
  appId: process.env.NEXT_PUBLIC_BASE44_APP_ID || '699871557dfcaafa02868052',
  apiKey: process.env.BASE44_API_KEY || '',
} as const;

export async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const result = await base44Fetch<T>(endpoint, options);
  return Array.isArray(result) ? normalizeListResponse(result) as T : result;
}
