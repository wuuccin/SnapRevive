import type { Shot } from "@snaprevive/shared";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} 小时前`;
  return `${Math.floor(hr / 24)} 天前`;
}

export function RecentActivity({ shots }: { shots: Shot[] }) {
  const recent = shots
    .filter((s) => s.status === "done")
    .slice()
    .sort((a, b) => +new Date(b.capturedAt) - +new Date(a.capturedAt))
    .slice(0, 5);

  return (
    <div>
      <h3 className="label-display mb-2.5 text-sm uppercase tracking-wider text-violet-300/90">最近唤醒</h3>
      {recent.length === 0 ? (
        <p className="text-sm text-violet-400/70">还没有唤醒的截图</p>
      ) : (
        <ol className="relative space-y-1.5 border-l border-violet-500/30 pl-3">
          {recent.map((shot) => (
            <li key={shot.id} className="relative">
              <span className="absolute -left-[17px] top-2 h-2.5 w-2.5 rounded-full border-2 border-night bg-amber-300 shadow-[0_0_8px_rgba(253,224,71,0.6)]" />
              <div className="truncate text-sm text-ink">{shot.title || shot.filename}</div>
              <div className="text-xs text-ink-soft">
                {shot.docType} · {timeAgo(shot.capturedAt)}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
