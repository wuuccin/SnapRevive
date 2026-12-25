import type { Folder, Shot } from "@snaprevive/shared";
import { Link } from "react-router-dom";
import { splitByTerms } from "../highlight";
import { CardArt } from "./CardArt";
import { ShotCardMenu } from "./ShotCardMenu";

export function ShotCard(props: {
  shot: Shot;
  query?: string;
  reason?: string;
  highlights?: string[];
  index?: number;
  featured?: boolean;
  folders?: Folder[];
  onToggleFavorite?: (shot: Shot) => void;
  onEdit?: (shot: Shot) => void;
  onMoveToFolder?: (shot: Shot, folderId: string | null) => void;
  onCopy?: (shot: Shot) => void;
  onDelete?: (shot: Shot) => void;
}) {
  const terms =
    props.highlights && props.highlights.length > 0
      ? props.highlights
      : props.query
        ? [props.query]
        : [];
  const delay = `${Math.min((props.index ?? 0) * 40, 400)}ms`;
  const hasMenu = !!(props.onDelete || props.onEdit || props.onCopy || props.onToggleFavorite);
  return (
    <div className="group relative animate-fade-up" style={{ animationDelay: delay }}>
    <Link
      to={`/s/${props.shot.id}${props.query ? `?q=${encodeURIComponent(props.query)}` : ""}`}
      className={`block overflow-hidden rounded-xl border bg-night-2/60 backdrop-blur-sm transition duration-300 hover:-translate-y-1 ${
        props.featured
          ? "border-amber-400/70 shadow-lift ring-1 ring-amber-300/40"
          : "border-violet-500/25 crystal-card"
      }`}
    >
      <div className="relative">
        <CardArt shot={props.shot} />
        <span className="poster-badge">{props.shot.docType}</span>
        <span className="poster-time">
          {(props.shot.contentTime ?? props.shot.capturedAt).slice(5, 10)}
        </span>
        {props.shot.status !== "done" ? (
          <div className="absolute inset-0 z-[3] flex items-center justify-center bg-night/55 text-sm text-ink-soft backdrop-blur-[2px]">
            {props.shot.status === "failed" ? (
              <span className="text-danger">识别失败</span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="magic-spinner" />
                魔法解析中…
              </span>
            )}
          </div>
        ) : null}
        {props.featured ? (
          <span className="absolute bottom-2 left-2 z-[2] rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-2.5 py-1 text-xs font-semibold text-night-3 shadow-sm">
            ✨ 最佳匹配
          </span>
        ) : props.reason ? (
          <span className="absolute bottom-2 left-2 z-[2] rounded-full bg-violet-600 px-2.5 py-1 text-xs text-white shadow-sm">
            命中
          </span>
        ) : null}
        {props.shot.dupCount > 1 ? (
          <span className="absolute bottom-2 right-2 z-[2] rounded-full bg-night-2/80 px-2 py-0.5 text-xs text-violet-300 shadow-sm">
            ×{props.shot.dupCount}
          </span>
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
        {props.shot.summary ? (
          <div className="line-clamp-2 text-xs leading-relaxed text-ink-dim">{props.shot.summary}</div>
        ) : null}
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
  );
}
