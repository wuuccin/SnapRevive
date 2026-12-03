import type { Shot } from "@snaprevive/shared";

export function TagCloud({ shots, onPick }: { shots: Shot[]; onPick: (tag: string) => void }) {
  const counts = new Map<string, number>();
  for (const shot of shots) {
    for (const tag of shot.tags) {
      const key = tag.trim();
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16);

  if (tags.length === 0) {
    return (
      <div>
        <h3 className="label-display mb-2.5 text-sm uppercase tracking-wider text-violet-300/90">热门标签</h3>
        <p className="text-sm text-violet-400/70">识别完成后这里会出现标签</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="label-display mb-2.5 text-sm uppercase tracking-wider text-violet-300/90">热门标签</h3>
      <div className="flex flex-wrap gap-1.5">
        {tags.map(([tag, count]) => {
          const ratio = count / tags[0]![1];
          const size = ratio > 0.66 ? "text-sm" : ratio > 0.33 ? "text-xs" : "text-xs";
          return (
            <button
              key={tag}
              onClick={() => onPick(tag)}
              className={`chip ${size} hover:border-violet-400 hover:bg-violet-500/20`}
            >
              #{tag}
              <span className="ml-1 text-amber-300">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
