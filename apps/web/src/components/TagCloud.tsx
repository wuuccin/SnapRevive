export function TagCloud({
  byTag,
  customTags = [],
  active,
  onPick,
  onCreate,
  onRename,
  onDelete,
}: {
  byTag: Record<string, number>;
  customTags?: string[];
  active?: string | null;
  onPick: (tag: string) => void;
  onCreate: () => void;
  onRename: (tag: string) => void;
  onDelete: (tag: string) => void;
}) {
  const merged = new Map<string, number>();
  for (const [tag, count] of Object.entries(byTag)) {
    if (count > 0) merged.set(tag, count);
  }
  for (const tag of customTags) {
    if (!merged.has(tag)) merged.set(tag, 0);
  }
  const tags = [...merged.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans-CN"),
  );

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="label-display text-sm uppercase tracking-wider text-violet-300/90">
          热门标签
        </h3>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-violet-400/40 px-2.5 py-1 text-xs text-violet-300 transition hover:border-amber-300/60 hover:text-amber-200"
        >
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          新建标签
        </button>
      </div>

      {tags.length === 0 ? (
        <p className="text-sm text-violet-400/70">
          还没有标签。新建一个，或在截图详情里给图片打标。
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {tags.map(([tag, count]) => {
            const isActive = active === tag;
            return (
              <div
                key={tag}
                className={`group/tag inline-flex items-center rounded-full border transition ${
                  isActive
                    ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                    : "border-violet-500/25 bg-violet-500/[0.08] text-violet-200/85 hover:border-violet-400/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPick(tag)}
                  className="py-1 pl-2.5 pr-1 text-xs"
                >
                  #{tag}
                  <span
                    className={`ml-1 ${count > 0 ? "text-amber-300" : "text-violet-400/60"}`}
                  >
                    {count}
                  </span>
                </button>
                <span className="flex items-center gap-0.5 pr-1.5 md:opacity-0 md:transition md:group-hover/tag:opacity-100">
                  <button
                    type="button"
                    onClick={() => onRename(tag)}
                    aria-label={`重命名标签 ${tag}`}
                    title="重命名"
                    className="flex h-5 w-5 items-center justify-center rounded-full text-violet-300/70 transition hover:bg-violet-500/20 hover:text-amber-200"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z" />
                      <path d="m13.5 6.5 4 4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tag)}
                    aria-label={`删除标签 ${tag}`}
                    title="删除"
                    className="flex h-5 w-5 items-center justify-center rounded-full text-violet-300/70 transition hover:bg-red-400/15 hover:text-red-300"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden
                    >
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
