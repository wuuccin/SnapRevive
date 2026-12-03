import { DOC_TYPES, type Shot } from "@snaprevive/shared";

export function CategoryBars({
  shots,
  value,
  onChange,
}: {
  shots: Shot[];
  value: string;
  onChange: (type: string) => void;
}) {
  const counts = DOC_TYPES.map((type) => ({
    type,
    count: shots.filter((s) => s.docType === type).length,
  }));
  const total = counts.reduce((sum, c) => sum + c.count, 0) || 1;
  const active = value === "全部" ? "" : value;

  return (
    <div>
      <h3 className="label-display mb-2.5 text-sm uppercase tracking-wider text-violet-300/90">分类分布</h3>
      <div className="space-y-2">
        {counts.map(({ type, count }) => {
          const pct = Math.round((count / total) * 100);
          const isActive = active === type;
          return (
            <button
              key={type}
              onClick={() => onChange(isActive ? "全部" : type)}
              className="group block w-full"
            >
              <div className="flex items-center justify-between text-xs">
                <span className={isActive ? "font-medium text-amber-300" : "text-ink-soft"}>{type}</span>
                <span className="text-violet-400/80">{count}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-violet-500/15">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isActive ? "bg-gradient-to-r from-amber-300 to-amber-500" : "bg-violet-500/60 group-hover:bg-violet-500"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
