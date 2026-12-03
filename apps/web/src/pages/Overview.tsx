import { useState } from "react";
import { FilterChips } from "../components/FilterChips";
import { LibraryGrid } from "../components/LibraryGrid";
import { StatsBar } from "../components/StatsBar";
import { useLibrary } from "../library";

export default function Overview() {
  const { shots } = useLibrary();
  const [type, setType] = useState("全部");

  const visible = shots.filter((shot) => type === "全部" || shot.docType === type);

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">截图总览</h1>
      <StatsBar shots={shots} />
      <FilterChips value={type} onChange={setType} />
      <LibraryGrid shots={visible} />
    </div>
  );
}
