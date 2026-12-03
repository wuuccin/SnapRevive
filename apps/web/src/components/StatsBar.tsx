import type { Shot } from "@snaprevive/shared";

export function StatsBar({ shots }: { shots: Shot[] }) {
  const total = shots.length;
  const done = shots.filter((s) => s.status === "done").length;
  const processing = shots.filter((s) => s.status === "pending" || s.status === "processing").length;
  const failed = shots.filter((s) => s.status === "failed").length;

  const items = [
    { label: "总截图", value: total, dot: "bg-violet-500" },
    { label: "已唤醒", value: done, dot: "bg-amber-400" },
    { label: "解析中", value: processing, dot: "bg-violet-400" },
    { label: "失败", value: failed, dot: "bg-red-400" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="panel px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
            <span className="text-xs text-ink-soft">{item.label}</span>
          </div>
          <div className="mt-1 font-display text-3xl leading-none gold-text">{item.value}</div>
        </div>
      ))}
    </div>
  );
}
