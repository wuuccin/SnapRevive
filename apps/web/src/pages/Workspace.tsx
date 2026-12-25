import type { Shot } from "@snaprevive/shared";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { AlbumSticker } from "../components/AlbumSticker";
import { CategoryBars } from "../components/CategoryBars";
import { FolderOrbit } from "../components/FolderOrbit";
import { LibraryGrid } from "../components/LibraryGrid";
import { MemoryCalendar } from "../components/MemoryCalendar";
import { MemoryRail } from "../components/MemoryRail";
import { SearchBar } from "../components/SearchBar";
import { UploadDropzone } from "../components/UploadDropzone";
import { useLibrary } from "../library";
import { useToast } from "../toast";

const QUERIES = [
  "上个月那张说周三交材料的截图",
  "那个很贵的酒店订单",
  "顺丰的快递单号是多少",
  "报销发票一共多少钱",
];

const STEPS = [
  { title: "投入截图", desc: "拖入或选择图片，自动识别文字与要点" },
  { title: "一句话搜索", desc: "用模糊记忆描述画面，帮你找回那张图" },
  { title: "整理收藏", desc: "星标重要截图，分门别类收进收藏夹" },
];

export default function Workspace() {
  const { shots, folders, counts, refresh, loading } = useLibrary();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{
    ids: string[];
    reasons: Record<string, string>;
    highlights: Record<string, string[]>;
    total: number;
    hasMore: boolean;
    answer: string | null;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("全部");
  // 搜索结果可能命中未加载分页的旧截图，单独补齐后与列表数据合并展示
  const [extraShots, setExtraShots] = useState<Record<string, Shot>>({});

  const byId = useMemo(() => new Map(shots.map((shot) => [shot.id, shot])), [shots]);
  // 搜索结果只存 id，始终从最新数据派生，收藏/编辑/删除后立即同步
  const resultShots = useMemo(
    () =>
      results
        ? results.ids
            .map((id) => byId.get(id) ?? extraShots[id])
            .filter((shot): shot is Shot => Boolean(shot))
        : null,
    [results, byId, extraShots],
  );

  const recent = useMemo(
    () =>
      shots
        .filter((shot) => shot.status === "done")
        .slice()
        .sort((a, b) => +new Date(b.capturedAt) - +new Date(a.capturedAt))
        .slice(0, 8),
    [shots],
  );

  const categoryShots = useMemo(
    () => (category === "全部" ? shots : shots.filter((shot) => shot.docType === category)),
    [shots, category],
  );

  async function handleUpload(files: File[]) {
    if (files.length === 0) return;
    try {
      const res = await api.upload(files);
      if (res.failed.length > 0) {
        notify(`${res.failed.length} 个文件未能上传：${res.failed[0].error}`, "error");
      }
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
    }
  }

  async function handleSearch(override?: string) {
    const q = (override ?? query).trim();
    if (!q) {
      setResults(null);
      setSearchQuery("");
      return;
    }
    setBusy(true);
    try {
      const res = await api.search(q);
      const ids = res.results.map((hit) => hit.id);
      const missing = ids.filter((id) => !byId.has(id));
      if (missing.length > 0) {
        const fetched = await Promise.all(
          missing.map((id) => api.getShot(id).catch(() => null)),
        );
        setExtraShots((prev) => {
          const next = { ...prev };
          for (const shot of fetched) if (shot) next[shot.id] = shot;
          return next;
        });
      }
      setResults({
        ids,
        reasons: Object.fromEntries(res.results.map((hit) => [hit.id, hit.reason])),
        highlights: Object.fromEntries(res.results.map((hit) => [hit.id, hit.highlights])),
        total: res.total,
        hasMore: res.hasMore,
        answer: res.answer,
      });
      setSearchQuery(q);
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  function pickQuery(q: string) {
    setQuery(q);
    void handleSearch(q);
  }

  return (
    <div className="space-y-6">
      {/* 施法台：搜索与投递合并为同一块面板 */}
      <section className="panel relative overflow-hidden p-4 sm:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.10),transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.18),transparent_70%)]"
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.28em] text-violet-300/50">
                <span className="h-1 w-1 rounded-full bg-amber-300/80" />
                记忆观测 · SUMMON
              </div>
              <h1 className="label-cn-display mt-2 text-2xl leading-tight gold-text sm:text-3xl">
                把截图投入水晶球
              </h1>
              <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-soft">
                上传截图，或念出你记得的画面，让沉睡的记忆重新浮现。
              </p>
            </div>
            <div
              className="hidden shrink-0 drop-shadow-[0_0_34px_rgba(167,139,250,0.45)] sm:block"
              style={{ animation: "float 9s ease-in-out infinite" }}
            >
              <AlbumSticker size={94} />
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <SearchBar value={query} onChange={setQuery} onSubmit={() => handleSearch()} busy={busy} />

            <div className="flex items-center gap-3 px-1 text-[0.62rem] tracking-[0.22em] text-violet-400/45">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-violet-400/20" />
              或 · 直接投递一张截图
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-violet-400/20" />
            </div>

            <UploadDropzone onFiles={handleUpload} />
          </div>

          <div className="relative mt-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-xs text-violet-400/60">试试这样问</span>
              {QUERIES.map((q) => (
                <button
                  key={q}
                  onClick={() => pickQuery(q)}
                  className="chip shrink-0 whitespace-nowrap text-xs hover:border-violet-400 hover:bg-violet-500/20"
                >
                  ✦ {q}
                </button>
              ))}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-night-2/80 to-transparent"
            />
          </div>
        </div>
      </section>

      {loading && shots.length === 0 ? (
        <section className="panel flex items-center gap-3 p-6 text-sm text-violet-300/80">
          <span className="magic-spinner" />
          正在唤醒你的截图…
        </section>
      ) : results && resultShots ? (
        <section className="space-y-3">
          {results.answer ? (
            <div className="answer-panel animate-fade-up">
              <div className="text-[0.62rem] uppercase tracking-[0.26em] text-amber-300/80">Answer</div>
              <div className="answer-value mt-1.5">{results.answer}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-ink-dim">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_2px_rgba(52,211,153,.6)]" />
                来自 {resultShots.length} 张相关截图 · 重排与答案同一次模型调用
              </div>
              <div className="relative z-10 mt-3 flex gap-2">
                <button
                  type="button"
                  className="btn-primary px-4 py-1.5 text-sm"
                  onClick={() => {
                    void navigator.clipboard?.writeText(results.answer ?? "");
                    notify("答案已复制", "success");
                  }}
                >
                  复制答案
                </button>
                {resultShots[0] ? (
                  <Link
                    to={`/s/${resultShots[0].id}?q=${encodeURIComponent(searchQuery)}`}
                    className="btn-ghost"
                  >
                    查看出处
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-sm text-ink-soft">
            <span>
              找到 <b className="text-ink">{results.total}</b> 条结果
              {results.hasMore ? `（展示前 ${resultShots.length} 条）` : null}
            </span>
            <button
              onClick={() => {
                setResults(null);
                setSearchQuery("");
              }}
              className="chip hover:border-violet-400 hover:bg-violet-500/20"
            >
              清除搜索
            </button>
          </div>
          <LibraryGrid
            shots={resultShots}
            query={searchQuery}
            reasons={results.reasons}
            highlights={results.highlights}
            onPickQuery={pickQuery}
            onShotDeleted={(id) => {
              setExtraShots((prev) => {
                if (!(id in prev)) return prev;
                const next = { ...prev };
                delete next[id];
                return next;
              });
              setResults((prev) =>
                prev
                  ? {
                      ...prev,
                      ids: prev.ids.filter((item) => item !== id),
                      total: Math.max(0, prev.total - 1),
                    }
                  : prev,
              );
            }}
          />
        </section>
      ) : (
        <section className="space-y-2">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[0.62rem] uppercase leading-none tracking-[0.24em] text-violet-300/45">
                recently awakened
              </div>
              <h2 className="label-cn-display mt-1.5 text-lg gold-text">
                {recent.length > 0 ? "记忆长廊" : "开始使用"}
              </h2>
              {recent.length > 0 ? (
                <p className="mt-0.5 text-xs text-violet-400/60">
                  最近 {recent.length} 张 · 按唤醒时间排列
                </p>
              ) : null}
            </div>
            {recent.length > 0 ? (
              <Link
                to="/overview"
                className="shrink-0 text-sm text-amber-300 transition hover:text-amber-200"
              >
                全部 {counts.total} 张 →
              </Link>
            ) : null}
          </div>

          {recent.length > 0 ? (
            <MemoryRail shots={recent} total={counts.total} />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {STEPS.map((step, index) => (
                <div
                  key={step.title}
                  className="panel group relative overflow-hidden p-4 transition hover:border-violet-400/50"
                >
                  <span className="absolute right-3 top-1.5 font-display text-3xl text-violet-500/15">
                    0{index + 1}
                  </span>
                  <div className="label-cn-display text-base text-ink">{step.title}</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.desc}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {!results && shots.length > 0 ? (
        <section className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
          <div className="space-y-3">
            <div className="panel p-4">
              <CategoryBars byDocType={counts.byDocType} value={category} onChange={setCategory} />
            </div>
            <FolderOrbit folders={folders} counts={counts} />
          </div>
          <MemoryCalendar shots={categoryShots} total={categoryShots.length} />
        </section>
      ) : null}
    </div>
  );
}
