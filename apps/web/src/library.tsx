import type { Folder, Shot, ShotCounts, TimelineResponse } from "@snaprevive/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";

const PAGE_SIZE = 60;
const MAX_PAGE_SIZE = 200;

const EMPTY_COUNTS: ShotCounts = {
  total: 0,
  favorites: 0,
  unfiled: 0,
  byFolder: {},
  byDocType: {},
  byTag: {},
  customTags: [],
  pending: 0,
  failed: 0,
  done: 0,
  todo: 0,
  openTodos: 0,
};

const EMPTY_TIMELINE: TimelineResponse = { due: [], trips: [], todos: [] };

type LibraryValue = {
  shots: Shot[];
  folders: Folder[];
  counts: ShotCounts;
  timeline: TimelineResponse;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
};

const LibraryContext = createContext<LibraryValue | null>(null);

/** 全站共享的截图 / 收藏夹数据层，避免各页面重复拉取 */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [counts, setCounts] = useState<ShotCounts>(EMPTY_COUNTS);
  const [timeline, setTimeline] = useState<TimelineResponse>(EMPTY_TIMELINE);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  // 刷新时保留当前已加载的条数，避免翻了几页后被重置回第一页
  const loadedCountRef = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const limit = Math.min(Math.max(loadedCountRef.current, PAGE_SIZE), MAX_PAGE_SIZE);
      const [data, folderData, timelineData] = await Promise.all([
        api.listShots({ limit }),
        api.listFolders(),
        api.getTimeline(),
      ]);
      setShots(data.shots);
      setFolders(folderData.folders);
      setCounts(data.counts);
      setTimeline(timelineData);
      setNextCursor(data.nextCursor);
      loadedCountRef.current = data.shots.length;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const data = await api.listShots({ limit: PAGE_SIZE, cursor: nextCursor });
      setShots((prev) => {
        const seen = new Set(prev.map((shot) => shot.id));
        const merged = [...prev, ...data.shots.filter((shot) => !seen.has(shot.id))];
        loadedCountRef.current = merged.length;
        return merged;
      });
      setCounts(data.counts);
      setNextCursor(data.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor]);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const pendingSignature = shots
    .filter((shot) => shot.status === "pending" || shot.status === "processing")
    .map((shot) => shot.id)
    .sort()
    .join(",");

  // 有解析中的截图时轮询；最多 3 分钟后停止，避免后端异常时无限请求
  useEffect(() => {
    if (!pendingSignature) return;
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      if (ticks > 120) {
        clearInterval(timer);
        return;
      }
      refresh().catch(() => undefined);
    }, 1500);
    return () => clearInterval(timer);
  }, [pendingSignature, refresh]);

  // 回到页面时补一次刷新，避免长时间挂起后状态陈旧
  useEffect(() => {
    const onFocus = () => refresh().catch(() => undefined);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  return (
    <LibraryContext.Provider
      value={{
        shots,
        folders,
        counts,
        timeline,
        loading,
        loadingMore,
        hasMore: nextCursor !== null,
        refresh,
        loadMore,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary 必须在 LibraryProvider 内使用");
  return value;
}
