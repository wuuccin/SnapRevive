import type { Folder, ShotCounts } from "@snaprevive/shared";
import { Link } from "react-router-dom";

/** 工作台底部：收藏夹星轨 + 少量全局统计 */
export function FolderOrbit({
  folders,
  counts,
}: {
  folders: Folder[];
  counts: ShotCounts;
}) {
  const list = folders
    .map((folder) => ({ ...folder, count: counts.byFolder[folder.id] ?? 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  const max = Math.max(1, ...list.map((folder) => folder.count));

  return (
    <div className="panel flex flex-col p-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <div className="text-[0.6rem] uppercase leading-none tracking-[0.24em] text-violet-300/45">
            collections
          </div>
          <h2 className="label-cn-display mt-1.5 text-lg gold-text">收藏星轨</h2>
        </div>
        <Link
          to="/folders"
          className="shrink-0 text-xs text-amber-300/90 transition hover:text-amber-200"
        >
          整理 →
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-2 py-2">
          <p className="text-sm leading-relaxed text-violet-400/70">
            还没有收藏夹。把想留住的记忆收进自己的星轨。
          </p>
          <Link to="/folders" className="chip text-xs">
            去建一个收藏夹
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((folder) => (
            <Link key={folder.id} to="/folders" className="group block">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-1.5">
                  <svg
                    className="h-3.5 w-3.5 shrink-0 text-amber-300/70"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M4 7a2 2 0 0 1 2-2h3l2 2h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z" />
                  </svg>
                  <span className="truncate text-ink-soft transition group-hover:text-ink">
                    {folder.name}
                  </span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-violet-300/80">
                  {folder.count}
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-violet-500/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500/70 to-amber-300/80 transition-all"
                  style={{ width: `${Math.max(8, (folder.count / max) * 100)}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-auto grid grid-cols-3 gap-2 border-t border-violet-500/10 pt-3">
        <div>
          <div className="text-lg leading-none text-amber-200">{counts.favorites}</div>
          <div className="mt-1 text-[0.62rem] text-violet-400/55">已收藏</div>
        </div>
        <div>
          <div className="text-lg leading-none text-violet-200">{counts.unfiled}</div>
          <div className="mt-1 text-[0.62rem] text-violet-400/55">未归档</div>
        </div>
        <div>
          <div className="text-lg leading-none text-violet-200">{counts.openTodos}</div>
          <div className="mt-1 text-[0.62rem] text-violet-400/55">待办</div>
        </div>
      </div>
    </div>
  );
}
