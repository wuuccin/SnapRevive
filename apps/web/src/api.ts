import type { Folder, SearchResponse, Shot, ShotPatch } from "@snaprevive/shared";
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

  // 单张操作
  deleteShot: (id: string) => request<{ ok: true }>(`/api/shots/${id}`, { method: "DELETE" }),
  updateShot: (id: string, patch: ShotPatch) =>
    request<{ shot: Shot }>(`/api/shots/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    }),
  setFavorite: (id: string, isFavorited: boolean) =>
    request<{ shot: Shot }>(`/api/shots/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isFavorited }),
    }),
  moveToFolder: (id: string, folderId: string | null) =>
    request<{ shot: Shot }>(`/api/shots/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ folderId }),
    }),
  copyImage: async (id: string): Promise<void> => {
    const res = await fetch(api.imageUrl(id));
    if (!res.ok) throw new Error("图片加载失败");
    const blob = await res.blob();
    const item = new ClipboardItem({ [blob.type]: blob });
    await navigator.clipboard.write([item]);
  },

  // 收藏夹
  listFolders: () => request<{ folders: Folder[] }>("/api/folders"),
  createFolder: (name: string) =>
    request<{ folder: Folder }>("/api/folders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  renameFolder: (id: string, name: string) =>
    request<{ folder: Folder }>(`/api/folders/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  deleteFolder: (id: string) =>
    request<{ ok: true }>(`/api/folders/${id}`, { method: "DELETE" }),
};
