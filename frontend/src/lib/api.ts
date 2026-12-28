import type { Session } from "./finance";
export async function api(path: string, body?: unknown): Promise<Session> {
  const r = await fetch("/api/" + path, {
    method: body ? (path === "book" ? "PUT" : "POST") : "GET",
    headers: { "X-Finora": "1", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Error(data.error || "Não foi possível acessar o serviço local.");
  return data;
}
