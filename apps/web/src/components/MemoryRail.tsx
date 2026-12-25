import type { Shot } from "@snaprevive/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CardArt } from "./CardArt";

function shotDate(shot: Shot): string {
  const raw = shot.contentTime ?? shot.capturedAt;
  return raw.slice(0, 10).slice(5).replace("-", ".");
}

/** 最近唤醒 —— 横向流动的记忆轨道（滚动吸附 + 两侧渐隐 + 悬浮箭头） */
export function MemoryRail({ shots, total }: { shots: Shot[]; total: number }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update, shots.length]);

  function slide(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 280), behavior: "smooth" });
  }

  return (
    <div className="relative">
      {canPrev ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-night/85 to-transparent"
        />
      ) : null}
      {canNext ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-night/85 to-transparent"
        />
      ) : null}

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory items-start gap-3.5 overflow-x-auto pb-5 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {shots.map((shot, index) => (
          <Link
            key={shot.id}
            to={`/s/${shot.id}`}
            className={`group relative w-[248px] shrink-0 snap-start animate-fade-up overflow-hidden rounded-2xl border border-violet-500/25 bg-night-2/70 transition duration-300 hover:z-10 hover:-translate-y-1.5 hover:border-amber-300/50 hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.95),0_0_32px_-12px_rgba(251,191,36,0.4)] sm:w-[300px] ${
              index % 2 === 1 ? "sm:mt-3" : ""
            }`}
            style={{ animationDelay: `${Math.min(index * 55, 330)}ms` }}
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-violet-950/40">
              <div className="absolute inset-0 [&_.poster-art]:h-full">
                <CardArt shot={shot} />
              </div>

              {/* 底部渐变，让标题始终可读 */}
              <div className="absolute inset-0 bg-gradient-to-t from-night via-night/45 to-transparent" />

              <span className="absolute left-2.5 top-2.5 rounded-full border border-white/10 bg-night/60 px-2 py-0.5 text-[0.66rem] text-violet-200/85 backdrop-blur">
                {shot.docType}
              </span>
              {shot.isFavorited ? (
                <span className="absolute right-2.5 top-2.5 text-sm text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]">
                  ✦
                </span>
              ) : null}

              <div className="absolute inset-x-0 bottom-0 p-3">
                <div className="truncate text-sm font-medium text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                  {shot.title || shot.filename}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[0.68rem] text-violet-200/65">
                  <span className="tabular-nums">{shotDate(shot)}</span>
                  {shot.tags[0] ? <span className="truncate">#{shot.tags[0]}</span> : null}
                </div>
              </div>
            </div>
          </Link>
        ))}
        <Link
          to="/overview"
          className="group flex h-[186px] w-[168px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-violet-400/25 bg-violet-500/[0.03] p-4 text-center transition hover:border-amber-300/50 hover:bg-amber-400/[0.06] sm:h-[225px] sm:w-[190px]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-400/30 bg-night/50 text-amber-300 shadow-[0_0_18px_-6px_rgba(251,191,36,0.6)] transition group-hover:border-amber-300/60 group-hover:shadow-[0_0_24px_-4px_rgba(251,191,36,0.7)]">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
            </svg>
          </span>
          <span className="text-sm text-violet-100">查看全部记忆</span>
          <span className="text-xs text-violet-400/60">共 {total} 张 →</span>
        </Link>
      </div>

      {canPrev ? (
        <button
          type="button"
          onClick={() => slide(-1)}
          aria-label="向左查看更多"
          className="absolute left-1 top-[38%] z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-violet-400/30 bg-night-2/90 text-violet-200 shadow-lg backdrop-blur transition hover:border-amber-300/60 hover:text-amber-200 md:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="m14 6-6 6 6 6" />
          </svg>
        </button>
      ) : null}

      {canNext ? (
        <button
          type="button"
          onClick={() => slide(1)}
          aria-label="向右查看更多"
          className="absolute right-1 top-[38%] z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-violet-400/30 bg-night-2/90 text-violet-200 shadow-lg backdrop-blur transition hover:border-amber-300/60 hover:text-amber-200 md:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="m10 6 6 6-6 6" />
          </svg>
        </button>
      ) : null}

      <div className="mt-1 text-center text-[0.66rem] tracking-[0.2em] text-violet-400/35 md:hidden">
        ← 左右滑动 · 翻阅记忆 →
      </div>
    </div>
  );
}
