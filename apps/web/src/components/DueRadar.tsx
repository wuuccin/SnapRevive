import type { Shot } from "@snaprevive/shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useLibrary } from "../library";
import { useToast } from "../toast";
import {
  classifyUpcoming,
  daysUntil,
  upcomingLabel,
  type UpcomingKind,
} from "../upcoming";

function toneFor(kind: UpcomingKind, days: number): string {
  switch (kind) {
    case "travel":
      return "bg-violet-500/15 text-violet-200";
    case "deadline":
      return days <= 3 ? "bg-red-500/20 text-red-300" : "bg-red-400/10 text-red-200/90";
    case "reservation":
      return "bg-amber-400/10 text-amber-200";
    case "event":
      return "bg-amber-400/15 text-amber-300";
    default:
      return days <= 3 ? "bg-amber-400/15 text-amber-300" : "bg-violet-400/10 text-violet-300";
  }
}

/** 总览顶部：未来 14 天的时间节点，按出行 / 预约 / 截止 / 活动给出对应说法 */
export function DueRadar() {
  const { timeline, refresh } = useLibrary();
  const { notify } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  if (timeline.due.length === 0) return null;

  async function addTodo(shot: Shot) {
    setBusy(shot.id);
    try {
      await api.updateShot(shot.id, { todoStatus: "open" });
      await refresh();
      notify("已加入待办", "success");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="panel p-4">
      <div className="mb-2.5 flex items-end justify-between gap-2">
        <div>
          <h2 className="label-cn-display text-lg gold-text">即将到来</h2>
          <p className="text-xs text-violet-400/70">未来 14 天 · 出行、预约、截止与活动</p>
        </div>
        <span className="chip shrink-0 text-xs">{timeline.due.length} 项</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {timeline.due.map((shot) => {
          const days = daysUntil(shot.contentTime!);
          const kind = classifyUpcoming(shot);
          return (
            <div
              key={shot.id}
              className="rounded-xl border border-violet-500/20 bg-night-2/50 p-3 transition hover:border-violet-400/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs ${toneFor(kind, days)}`}>
                  {upcomingLabel(kind, days)}
                </span>
                <span className="text-xs text-violet-400/80">{shot.contentTime}</span>
              </div>
              <Link
                to={`/s/${shot.id}`}
                className="mt-1.5 block truncate text-sm font-medium text-ink transition hover:text-amber-200"
              >
                {shot.title || shot.filename}
              </Link>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="truncate text-xs text-ink-soft">
                  {shot.location ?? shot.docType}
                </span>
                {shot.todoStatus === "open" ? (
                  <span className="shrink-0 text-xs text-amber-300">已在待办</span>
                ) : (
                  <button
                    type="button"
                    className="chip shrink-0 text-xs hover:border-amber-400 hover:text-amber-200 disabled:opacity-50"
                    disabled={busy === shot.id}
                    onClick={() => addTodo(shot)}
                  >
                    {busy === shot.id ? "加入中…" : "加入待办"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
