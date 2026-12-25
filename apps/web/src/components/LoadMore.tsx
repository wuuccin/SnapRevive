import { useLibrary } from "../library";
import { useToast } from "../toast";

/** 网格底部的“加载更多”，三处列表页共用 */
export function LoadMore() {
  const { shots, counts, hasMore, loadingMore, loadMore } = useLibrary();
  const { notify } = useToast();

  if (!hasMore) return null;

  return (
    <div className="flex flex-col items-center gap-1.5 pt-1">
      <button
        className="btn-ghost !px-6 !py-2"
        disabled={loadingMore}
        onClick={() => {
          loadMore().catch((e: unknown) => notify((e as Error).message, "error"));
        }}
      >
        {loadingMore ? "加载中…" : "加载更多"}
      </button>
      <span className="text-xs text-violet-400/70">
        已加载 {shots.length} / {counts.total}
      </span>
    </div>
  );
}
