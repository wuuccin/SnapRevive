import type { Folder, Shot } from "@snaprevive/shared";
import { Link } from "react-router-dom";
import { api } from "../api";
import { splitByTerms } from "../highlight";
import { ShotCardMenu } from "./ShotCardMenu";

export function ShotCard(props: {
  shot: Shot;
  query?: string;
  reason?: string;
  index?: number;
  featured?: boolean;
  folders?: Folder[];
  onToggleFavorite?: (shot: Shot) => void;
  onEdit?: (shot: Shot) => void;
  onMoveToFolder?: (shot: Shot, folderId: string | null) => void;
  onCopy?: (shot: Shot) => void;
  onDelete?: (shot: Shot) => void;
}) {
  const terms = props.query ? [props.query] : [];
  const delay = `${Math.min((props.index ?? 0) * 40, 400)}ms`;
  const hasMenu = !!(props.onDelete || props.onEdit || props.onCopy || props.onToggleFavorite);
  return (
    <Link
      to={`/s/${props.shot.id}${props.query ? `?q=${encodeURIComponent(props.query)}` : ""}`}
      style={{ animationDelay: delay }}
      className={`group block animate-fade-up overflow-hidden rounded-xl border bg-night-2/60 backdrop-blur-sm transition duration-300 hover:-translate-y-1 ${
        props.featured
          ? "border-amber-400/70 shadow-lift ring-1 ring-amber-300/40"
          : "border-violet-500/25 crystal-card"
      }`}
    >
      <div className="relative aspect-[4/3] bg-violet-950/40">
        {props.shot.status === "done" ? (
          <img
            src={api.imageUrl(props.shot.id)}
            alt={props.shot.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-base text-ink-soft">
            {props.shot.status === "failed" ? (
              <span className="text-danger">识别失败</span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="magic-spinner" />
                魔法解析中…
              </span>
            )}
          </div>
        )}
        {props.featured ? (
          <span className="absolute left-2 top-2 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-2.5 py-1 text-xs font-semibold text-night-3 shadow-sm">
            ✨ 最佳匹配
          </span>
        ) : props.reason ? (
          <span className="absolute left-2 top-2 rounded-full bg-violet-600 px-2.5 py-1 text-xs text-white shadow-sm">
            命中
          </span>
        ) : null}
        {props.shot.dupCount > 1 ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-night-2/80 px-2 py-0.5 text-xs text-violet-300 shadow-sm">
            ×{props.shot.dupCount}
          </span>
        ) : null}
        {hasMenu ? (
          <ShotCardMenu
            shot={props.shot}
            folders={props.folders ?? []}
            onToggleFavorite={props.onToggleFavorite ?? (() => {})}
            onEdit={props.onEdit ?? (() => {})}
            onMoveToFolder={props.onMoveToFolder ?? (() => {})}
            onCopy={props.onCopy ?? (() => {})}
            onDelete={props.onDelete ?? (() => {})}
          />
        ) : null}
      </div>
      <div className="space-y-1.5 px-3.5 pb-3.5 pt-2.5">
        <div className="truncate text-base font-semibold text-ink">
          {props.shot.isFavorited ? <span className="mr-1 text-amber-300">⭐</span> : null}
          {splitByTerms(props.shot.title || props.shot.filename, terms).map((segment, index) => (
            <span
              key={index}
              className={segment.hit ? "rounded bg-amber-400/30 px-0.5 text-amber-300" : undefined}
            >
              {segment.text}
            </span>
          ))}
        </div>
        <div className="truncate text-xs text-ink-soft">
          {props.shot.docType} · {props.shot.contentTime ?? props.shot.capturedAt.slice(0, 10)}
        </div>
        {props.reason ? (
          <div className="line-clamp-2 rounded bg-violet-500/15 px-2 py-1.5 text-xs leading-relaxed text-violet-200">
            {props.reason}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {props.shot.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-violet-500/25 bg-violet-950/30 px-2 py-0.5 text-xs text-violet-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
