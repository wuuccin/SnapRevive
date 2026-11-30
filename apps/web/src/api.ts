import type { SearchResponse, Shot } from "@snaprevive/shared";
import { getSessionId } from "./session";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "x-session-id": getSessionId(),
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as T;
}

export const api = {
  listShots: () => request<{ shots: Shot[] }>("/api/shots"),
  upload: (files: File[]) => {
    const form = new FormData();
    for (const file of files) form.append("files", file);
    return request<{ ids: string[] }>("/api/uploads", { method: "POST", body: form });
  },
  search: (query: string) =>
    request<SearchResponse>("/api/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query }),
    }),
  getShot: (id: string) => request<Shot>(`/api/shots/${id}`),
  imageUrl: (id: string) =>
    `/api/shots/${id}/image?session=${encodeURIComponent(getSessionId())}`,
  reset: () => request<{ ok: true }>("/api/demo/reset", { method: "POST" }),
  seed: () => request<{ seeded: number; skipped: number }>("/api/demo/seed", { method: "POST" }),
};
