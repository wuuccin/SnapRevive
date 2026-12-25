import type { Folder, Shot } from "@snaprevive/shared";
import { EmptyState } from "./EmptyState";
import { ShotCard } from "./ShotCard";

export function ShotGrid(props: {
  shots: Shot[];
  query?: string;
  reasons?: Record<string, string>;
  highlights?: Record<string, string[]>;
  rail?: boolean;
  onPickQuery?: (query: string) => void;
  folders?: Folder[];
  onToggleFavorite?: (shot: Shot) => void;
  onEdit?: (shot: Shot) => void;
  onMoveToFolder?: (shot: Shot, folderId: string | null) => void;
  onCopy?: (shot: Shot) => void;
  onDelete?: (shot: Shot) => void;
}) {
  if (props.shots.length === 0) {
    return <EmptyState onPick={props.onPickQuery ?? (() => undefined)} />;
  }
  return (
    <div className={props.rail ? "memory-rail" : "grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4"}>
      {props.shots.map((shot, index) => (
        <ShotCard
          key={shot.id}
          shot={shot}
          query={props.query}
          reason={props.reasons?.[shot.id]}
          highlights={props.highlights?.[shot.id]}
          index={index}
          featured={Boolean(props.reasons?.[shot.id]) && index === 0}
          folders={props.folders}
          onToggleFavorite={props.onToggleFavorite}
          onEdit={props.onEdit}
          onMoveToFolder={props.onMoveToFolder}
          onCopy={props.onCopy}
          onDelete={props.onDelete}
        />
      ))}
    </div>
  );
}
