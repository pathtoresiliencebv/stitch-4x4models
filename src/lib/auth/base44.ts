import "server-only";
import { appId } from "@/lib/base44-transport";
import type { AuthUser } from "./casdoor";

const api = `https://base44.app/api/apps/${appId}`;

export async function signIn(email: string, password: string): Promise<string | null> {
  const response = await fetch(`${api}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const { access_token } = await response.json();
  return typeof access_token === "string" ? access_token : null;
}

export async function base44User(token: string): Promise<AuthUser | null> {
  const response = await fetch(`${api}/entities/User/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  const user = await response.json();
  if (!user?.id || !user.email) return null;
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name || user.email,
    role: user.role === "admin" ? "admin" : "user",
  };
}
