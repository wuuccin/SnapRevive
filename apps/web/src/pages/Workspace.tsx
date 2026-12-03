import type { Shot } from "@snaprevive/shared";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { AlbumSticker } from "../components/AlbumSticker";
import { LibraryGrid } from "../components/LibraryGrid";
import { SearchBar } from "../components/SearchBar";
import { UploadDropzone } from "../components/UploadDropzone";
import { useLibrary } from "../library";

const QUERIES = [
  "上个月那张说周三交材料的截图",
  "那个很贵的酒店订单",
  "顺丰的快递单号是多少",
  "报销发票一共多少钱",
];

const STEPS = [
  { icon: "📥", title: "投入截图", desc: "拖入或选择图片，自动识别文字与要点" },
  { icon: "🔍", title: "一句话搜索", desc: "用模糊记忆描述画面，帮你找回那张图" },
  { icon: "📚", title: "整理收藏", desc: "星标重要截图，分门别类收进收藏夹" },
];

export default function Workspace() {
  const { shots, refresh } = useLibrary();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Shot[] | null>(null);
  const [reasons, setReasons] = useState<Record<string, string> | undefined>(undefined);

  const byId = useMemo(() => new Map(shots.map((shot) => [shot.id, shot])), [shots]);

  const recent = useMemo(
    () =>
      shots
        .filter((shot) => shot.status === "done")
        .slice()
        .sort((a, b) => +new Date(b.capturedAt) - +new Date(a.capturedAt))
        .slice(0, 8),
    [shots],
  );

  async function handleUpload(files: File[]) {
    if (files.length === 0) return;
    await api.upload(files);
    await refresh();
  }

  async function handleSearch(override?: string) {
    const q = (override ?? query).trim();
    if (!q) {
      setResults(null);
      setReasons(undefined);
      return;
    }
    setBusy(true);
    try {
      const res = await api.search(q);
      setResults(res.results.map((hit) => byId.get(hit.id)).filter((shot): shot is Shot => Boolean(shot)));
      setReasons(Object.fromEntries(res.results.map((hit) => [hit.id, hit.reason])));
    } finally {
      setBusy(false);
    }
  }

  function pickQuery(q: string) {
    setQuery(q);
    void handleSearch(q);
  }

  return (
    <div className="space-y-5">
      {/* 主搜索 / 上传区 */}
      <section className="space-y-3">
        <div className="flex flex-col items-center gap-1.5 pt-1 text-center">
          <div
            className="drop-shadow-[0_0_34px_rgba(167,139,250,0.5)]"
            style={{ animation: "float 9s ease-in-out infinite" }}
          >
            <AlbumSticker size={106} />
          </div>
          <h1 className="label-cn-display mt-1 text-2xl gold-text">把截图投入水晶球</h1>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            上传截图，或念出你记得的画面，让沉睡的记忆重新浮现。
          </p>
        </div>

        <SearchBar value={query} onChange={setQuery} onSubmit={() => handleSearch()} busy={busy} />
        <UploadDropzone onFiles={handleUpload} />

        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          <span className="text-xs text-violet-400/70">试试这样问</span>
          {QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => pickQuery(q)}
              className="chip text-xs hover:border-violet-400 hover:bg-violet-500/20"
            >
              ✦ {q}
            </button>
          ))}
        </div>
      </section>

      {results ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-sm text-ink-soft">
            <span>
              找到 <b className="text-ink">{results.length}</b> 条结果
            </span>
            <button
              onClick={() => {
                setResults(null);
                setReasons(undefined);
              }}
              className="chip hover:border-violet-400 hover:bg-violet-500/20"
            >
              清除搜索
            </button>
          </div>
          <LibraryGrid shots={results} query={query} reasons={reasons} onPickQuery={pickQuery} />
        </section>
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="label-cn-display text-lg gold-text">
              {recent.length > 0 ? "最近唤醒" : "开始使用"}
            </h2>
            {recent.length > 0 ? (
              <Link to="/overview" className="text-sm text-amber-300 transition hover:text-amber-200">
                查看全部 →
              </Link>
            ) : null}
          </div>

          {recent.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {recent.map((shot) => (
                <Link
                  key={shot.id}
                  to={`/s/${shot.id}`}
                  className="group overflow-hidden rounded-xl border border-violet-500/20 bg-night-2/60 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-violet-400/50"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-violet-950/40">
                    <img
                      src={api.imageUrl(shot.id)}
                      alt={shot.title || shot.filename}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-2.5 py-2">
                    <div className="truncate text-sm font-medium text-ink">
                      {shot.title || shot.filename}
                    </div>
                    <div className="truncate text-xs text-ink-soft">{shot.docType}</div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.title} className="panel p-4 transition hover:border-violet-400/50">
                  <div className="text-2xl">{step.icon}</div>
                  <div className="mt-2 label-cn-display text-base text-ink">{step.title}</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.desc}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
