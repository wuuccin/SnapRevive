import type { Shot } from "@snaprevive/shared";
import { useMemo, useState } from "react";
import { FolderSidebar } from "../components/FolderSidebar";
import { LibraryGrid } from "../components/LibraryGrid";
import { useLibrary } from "../library";

export default function Folders() {
  const { shots, folders, refresh } = useLibrary();
  const [selected, setSelected] = useState<string | null>(null);

  const inFolder = (shot: Shot) => {
    if (!selected) return true;
    if (selected === "favorites") return shot.isFavorited;
    if (selected === "unfiled") return shot.folderId == null;
    return shot.folderId === selected;
  };

  const visible = shots.filter(inFolder);

  const counts = useMemo(() => {
    const byFolder: Record<string, number> = {};
    let favorites = 0;
    let unfiled = 0;
    for (const shot of shots) {
      if (shot.isFavorited) favorites++;
      if (shot.folderId == null) unfiled++;
      else byFolder[shot.folderId] = (byFolder[shot.folderId] ?? 0) + 1;
    }
    return { favorites, unfiled, byFolder };
  }, [shots]);

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">收藏夹</h1>
      <div className="grid gap-3 md:grid-cols-[260px_minmax(0,1fr)]">
        <FolderSidebar
          folders={folders}
          selected={selected}
          onSelect={setSelected}
          counts={counts}
          onChanged={refresh}
        />
        <LibraryGrid shots={visible} />
      </div>
    </div>
  );
}
