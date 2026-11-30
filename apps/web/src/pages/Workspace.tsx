import type { SearchResponse, Shot } from "@snaprevive/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { FilterChips } from "../components/FilterChips";
import { SearchBar } from "../components/SearchBar";
import { ShotGrid } from "../components/ShotGrid";
import { UploadDropzone } from "../components/UploadDropzone";

export default function Workspace() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("全部");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const data = await api.listShots();
    setShots(data.shots);
  }, []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (shots.some((shot) => shot.status === "pending" || shot.status === "processing")) {
        refresh().catch(() => undefined);
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [shots, refresh]);

  async function handleUpload(files: File[]) {
    if (files.length === 0) return;
    await api.upload(files);
    await refresh();
  }

  async function handleSearch() {
    if (!query.trim()) {
      setResult(null);
      return;
    }
    setBusy(true);
    try {
      setResult(await api.search(query.trim()));
    } finally {
      setBusy(false);
    }
  }

  const byId = useMemo(() => new Map(shots.map((shot) => [shot.id, shot])), [shots]);

  const visible = result
    ? result.results.map((hit) => byId.get(hit.id)).filter((shot): shot is Shot => Boolean(shot))
    : shots.filter((shot) => type === "全部" || shot.docType === type);

  const reasons = result
    ? Object.fromEntries(result.results.map((hit) => [hit.id, hit.reason]))
    : undefined;

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <header className="flex items-baseline justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <h1 className="text-lg font-semibold">SnapRevive</h1>
        </div>
        <span className="text-xs text-zinc-500">已复活 {shots.filter((shot) => shot.status === "done").length} 张</span>
      </header>

      <SearchBar value={query} onChange={setQuery} onSubmit={handleSearch} busy={busy} />

      {result ? (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            找到 {result.results.length} 条结果
            {result.degraded ? " · 已降级为本地排序" : ""}
          </span>
          <button
            onClick={() => setResult(null)}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1"
          >
            清除搜索
          </button>
        </div>
      ) : (
        <FilterChips value={type} onChange={setType} />
      )}

      <UploadDropzone onFiles={handleUpload} />

      <ShotGrid shots={visible} query={result ? query : undefined} reasons={reasons} />
    </div>
  );
}
