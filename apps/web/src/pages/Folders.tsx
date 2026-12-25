import type { Shot } from "@snaprevive/shared";
import { useState } from "react";
import { FolderSidebar } from "../components/FolderSidebar";
import { LibraryGrid } from "../components/LibraryGrid";
import { LoadMore } from "../components/LoadMore";
import { useLibrary } from "../library";

export default function Folders() {
  const { shots, folders, counts, refresh } = useLibrary();
  const [selected, setSelected] = useState<string | null>(null);

  const inFolder = (shot: Shot) => {
    if (!selected) return true;
    if (selected === "favorites") return shot.isFavorited;
    if (selected === "unfiled") return shot.folderId == null;
    return shot.folderId === selected;
  };

  const visible = shots.filter(inFolder);

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">收藏夹</h1>
      <div className="grid gap-3 md:grid-cols-[260px_minmax(0,1fr)]">
        <FolderSidebar
          folders={folders}
          selected={selected}
          onSelect={setSelected}
          counts={{ favorites: counts.favorites, unfiled: counts.unfiled, byFolder: counts.byFolder }}
          onChanged={refresh}
        />
        <div className="space-y-3">
          <LibraryGrid shots={visible} />
          <LoadMore />
        </div>
      </div>
    </div>
  );
}
