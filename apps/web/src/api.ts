import type {
  Folder,
  SearchResponse,
  Shot,
  ShotListResponse,
  ShotPatch,
  TimelineResponse,
} from "@snaprevive/shared";
import { getSessionId } from "./session";

async function errorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: unknown; message?: unknown };
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
  } catch {
    // 响应不是 JSON 时退回状态文本
  }
  return response.statusText || `请求失败（${response.status}）`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "x-session-id": getSessionId(),
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as T;
}

export const api = {
  listShots: (options?: { limit?: number; cursor?: string | null }) => {
    const params = new URLSearchParams();
    if (options?.limit) params.set("limit", String(options.limit));
    if (options?.cursor) params.set("cursor", options.cursor);
    const qs = params.toString();
    return request<ShotListResponse>(`/api/shots${qs ? `?${qs}` : ""}`);
  },
  upload: (files: File[]) => {
    const form = new FormData();
    for (const file of files) form.append("files", file);
    return request<{
      ids: string[];
      failed: Array<{ filename: string; error: string }>;
    }>("/api/uploads", { method: "POST", body: form });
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
  thumbUrl: (id: string) =>
    `/api/shots/${id}/thumb?session=${encodeURIComponent(getSessionId())}`,
  reset: () => request<{ ok: true }>("/api/demo/reset", { method: "POST" }),
  seed: () => request<{ seeded: number; skipped: number }>("/api/demo/seed", { method: "POST" }),
  getTimeline: () => request<TimelineResponse>("/api/timeline"),
  updateTrip: (key: string, patch: { name?: string; excludeShotId?: string }) =>
    request<{ override: { name: string | null; excludedIds: string[] } }>("/api/trips", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, ...patch }),
    }),

  // 单张操作
  deleteShot: (id: string) => request<{ ok: true }>(`/api/shots/${id}`, { method: "DELETE" }),
  retryShot: (id: string) =>
    request<{ ok: true }>(`/api/shots/${id}/retry`, { method: "POST" }),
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
  copyImage: async (id: string): Promise<"clipboard" | "download"> => {
    const res = await fetch(api.imageUrl(id));
    if (!res.ok) throw new Error(await errorMessage(res));
    const blob = await res.blob();
    if (navigator.clipboard && typeof window.ClipboardItem !== "undefined") {
      try {
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
        return "clipboard";
      } catch {
        // Safari / 非安全上下文会拒绝，降级为下载
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `snapshot-${id}.${blob.type === "image/png" ? "png" : "jpg"}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return "download";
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

  // 标签库
  createTag: (name: string) =>
    request<{ ok: true }>("/api/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  renameTag: (from: string, to: string) =>
    request<{ ok: true }>(`/api/tags/${encodeURIComponent(from)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: to }),
    }),
  deleteTag: (name: string) =>
    request<{ ok: true }>(`/api/tags/${encodeURIComponent(name)}`, { method: "DELETE" }),
};
