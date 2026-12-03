import { useState } from "react";
import { CategoryBars } from "../components/CategoryBars";
import { LibraryGrid } from "../components/LibraryGrid";
import { TagCloud } from "../components/TagCloud";
import { useLibrary } from "../library";

export default function Categories() {
  const { shots } = useLibrary();
  const [type, setType] = useState("全部");
  const [tag, setTag] = useState<string | null>(null);

  const visible = shots.filter(
    (shot) => (type === "全部" || shot.docType === type) && (!tag || shot.tags.includes(tag)),
  );

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">截图分类</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="panel p-4">
          <CategoryBars shots={shots} value={type} onChange={setType} />
        </div>
        <div className="panel p-4">
          <TagCloud shots={shots} onPick={(t) => setTag(tag === t ? null : t)} />
        </div>
      </div>
      {tag ? (
        <button className="chip" onClick={() => setTag(null)}>
          标签 #{tag} ✕
        </button>
      ) : null}
      <LibraryGrid shots={visible} />
    </div>
  );
}
