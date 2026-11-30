import type { Shot } from "@snaprevive/shared";
import { ShotCard } from "./ShotCard";

export function ShotGrid(props: {
  shots: Shot[];
  query?: string;
  reasons?: Record<string, string>;
}) {
  if (props.shots.length === 0) {
    return <div className="py-16 text-center text-sm text-zinc-500">还没有截图，先上传几张试试</div>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {props.shots.map((shot) => (
        <ShotCard
          key={shot.id}
          shot={shot}
          query={props.query}
          reason={props.reasons?.[shot.id]}
        />
      ))}
    </div>
  );
}
