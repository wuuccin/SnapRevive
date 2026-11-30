import type { Shot } from "@snaprevive/shared";
import { Link } from "react-router-dom";
import { api } from "../api";
import { splitByTerms } from "../highlight";

export function ShotCard(props: { shot: Shot; query?: string; reason?: string }) {
  const terms = props.query ? [props.query] : [];
  return (
    <Link
      to={`/s/${props.shot.id}${props.query ? `?q=${encodeURIComponent(props.query)}` : ""}`}
      className="block overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-emerald-400"
    >
      <div className="relative aspect-[4/3] bg-zinc-100">
        {props.shot.status === "done" ? (
          <img src={api.imageUrl(props.shot.id)} alt={props.shot.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            {props.shot.status === "failed" ? "识别失败" : "识别中…"}
          </div>
        )}
        {props.reason ? (
          <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-xs text-white">命中</span>
        ) : null}
      </div>
      <div className="space-y-1 p-3">
        <div className="truncate font-medium">
          {splitByTerms(props.shot.title || props.shot.filename, terms).map((segment, index) => (
            <span key={index} className={segment.hit ? "bg-emerald-100 text-emerald-800" : undefined}>
              {segment.text}
            </span>
          ))}
        </div>
        <div className="truncate text-xs text-zinc-500">
          {props.shot.docType} · {props.shot.contentTime ?? props.shot.capturedAt.slice(0, 10)}
        </div>
        {props.reason ? <div className="line-clamp-2 text-xs text-emerald-700">{props.reason}</div> : null}
        <div className="flex flex-wrap gap-1">
          {props.shot.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full border border-zinc-200 px-2 text-xs text-zinc-500">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
