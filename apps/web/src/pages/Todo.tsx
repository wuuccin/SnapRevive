import type { Shot } from "@snaprevive/shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { LoadMore } from "../components/LoadMore";
import { RecentActivity } from "../components/RecentActivity";
import { useLibrary } from "../library";
import { useToast } from "../toast";
import { classifyUpcoming, daysUntil, upcomingLabel } from "../upcoming";

export default function Todo() {
  const { shots, counts, timeline, refresh } = useLibrary();
  const { notify } = useToast();
  const [retrying, setRetrying] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Shot | null>(null);
  const [busyTodo, setBusyTodo] = useState<string | null>(null);
  const processing = shots.filter((s) => s.status === "pending" || s.status === "processing");
  const failed = shots.filter((s) => s.status === "failed");

  async function setTodo(shot: Shot, status: "done" | null) {
    setBusyTodo(shot.id);
    try {
      await api.updateShot(shot.id, { todoStatus: status });
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusyTodo(null);
    }
  }

  async function retry(shot: Shot) {
    setRetrying(shot.id);
    try {
      await api.retryShot(shot.id);
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setRetrying(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.deleteShot(deleting.id);
      setDeleting(null);
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">待办</h1>
      <div className="panel p-4">
        <h2 className="label-cn-display mb-2 text-lg text-ink">
          我的待办（{counts.openTodos}）
        </h2>
        {timeline.todos.length === 0 ? (
          <p className="text-sm text-violet-400/70">
            还没有手动加入的待办。去总览的「即将到来」挑一项吧。
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {timeline.todos.map((shot) => (
              <li key={shot.id} className="flex items-center justify-between gap-2">
                <Link to={`/s/${shot.id}`} className="flex min-w-0 items-center gap-2 text-ink">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  <span className="truncate hover:text-amber-200">
                    {shot.title || shot.filename}
                  </span>
                  {shot.contentTime ? (
                    <span className="shrink-0 text-xs text-violet-400/80">
                      {upcomingLabel(classifyUpcoming(shot), daysUntil(shot.contentTime))}
                    </span>
                  ) : null}
                </Link>
                <span className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    className="chip hover:border-amber-400 hover:text-amber-200 disabled:opacity-50"
                    disabled={busyTodo === shot.id}
                    onClick={() => setTodo(shot, "done")}
                  >
                    完成
                  </button>
                  <button
                    type="button"
                    className="chip hover:border-red-400 hover:text-red-300 disabled:opacity-50"
                    disabled={busyTodo === shot.id}
                    onClick={() => setTodo(shot, null)}
                  >
                    移除
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="panel p-4">
          <h2 className="label-cn-display mb-2 text-lg text-ink">解析中（{counts.pending}）</h2>
          {processing.length === 0 ? (
            <p className="text-sm text-violet-400/70">没有正在解析的截图</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {processing.map((shot) => (
                <li key={shot.id} className="flex items-center gap-2 truncate text-ink">
                  <span className="h-1.5 w-1.5 animate-twinkle rounded-full bg-violet-400" />
                  <Link to={`/s/${shot.id}`} className="truncate hover:text-amber-200">
                    {shot.title || shot.filename}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel p-4">
          <h2 className="label-cn-display mb-2 text-lg text-ink">需要处理（{counts.failed}）</h2>
          {failed.length === 0 ? (
            <p className="text-sm text-violet-400/70">没有失败的截图</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {failed.map((shot) => (
                <li key={shot.id} className="flex items-center justify-between gap-2">
                  <Link to={`/s/${shot.id}`} className="flex min-w-0 items-center gap-2 text-ink">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                    <span className="truncate hover:text-amber-200">{shot.title || shot.filename}</span>
                  </Link>
                  <span className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      className="chip hover:border-amber-400 hover:text-amber-200 disabled:opacity-50"
                      disabled={retrying === shot.id}
                      onClick={() => retry(shot)}
                    >
                      {retrying === shot.id ? "重试中…" : "重试"}
                    </button>
                    <button
                      type="button"
                      className="chip hover:border-red-400 hover:text-red-300"
                      onClick={() => setDeleting(shot)}
                    >
                      删除
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="panel p-4">
        <RecentActivity shots={shots} />
      </div>
      <LoadMore />
      <div className="text-sm text-violet-400/80">
        浏览全部？去{" "}
        <Link to="/overview" className="text-amber-300 hover:text-amber-200">
          截图总览 →
        </Link>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="删除这张截图？"
        danger
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        删除后图片文件会一并清除，且无法恢复。
        {deleting ? (
          <div className="mt-1 truncate text-sm text-ink-soft">「{deleting.title || deleting.filename}」</div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
