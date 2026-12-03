import type { Folder, Shot } from "@snaprevive/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";

type LibraryValue = {
  shots: Shot[];
  folders: Folder[];
  refresh: () => Promise<void>;
};

const LibraryContext = createContext<LibraryValue | null>(null);

/** 全站共享的截图 / 收藏夹数据层，避免各页面重复拉取 */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);

  const refresh = useCallback(async () => {
    const [data, folderData] = await Promise.all([api.listShots(), api.listFolders()]);
    setShots(data.shots);
    setFolders(folderData.folders);
  }, []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  // 有截图在解析中时轮询刷新
  useEffect(() => {
    const timer = setInterval(() => {
      if (shots.some((shot) => shot.status === "pending" || shot.status === "processing")) {
        refresh().catch(() => undefined);
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [shots, refresh]);

  return (
    <LibraryContext.Provider value={{ shots, folders, refresh }}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary 必须在 LibraryProvider 内使用");
  return value;
}
