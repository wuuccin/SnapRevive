import type { Folder } from "@snaprevive/shared";
import { useState } from "react";
import { api } from "../api";
import { useToast } from "../toast";
import { ConfirmDialog } from "./ConfirmDialog";

export function FolderSidebar(props: {
  folders: Folder[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  counts: { favorites: number; unfiled: number; byFolder: Record<string, number> };
  onChanged: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");
  const [deleting, setDeleting] = useState<Folder | null>(null);
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();

  const itemCls = (active: boolean) =>
    `flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
      active ? "bg-violet-500/20 text-ink" : "text-ink-soft hover:bg-violet-500/10 hover:text-ink"
    }`;

  const create = async () => {
    const name = newName.trim().slice(0, 40);
    if (!name) return;
    setBusy(true);
    try {
      await api.createFolder(name);
      setNewName("");
      setCreating(false);
      props.onChanged();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const startRename = (f: Folder) => {
    setRenamingId(f.id);
    setRenameName(f.name);
  };
  const commitRename = async () => {
    if (!renamingId) return;
    const name = renameName.trim().slice(0, 40);
    if (!name) {
      setRenamingId(null);
      return;
    }
    setBusy(true);
    try {
      await api.renameFolder(renamingId, name);
      setRenamingId(null);
      props.onChanged();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteFolder(deleting.id);
      setDeleting(null);
      if (props.selected === deleting.id) props.onSelect(null);
      props.onChanged();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="label-display gold-text text-sm">📚 收藏夹</h3>
        <button
          className="text-violet-300 hover:text-amber-300"
          onClick={() => setCreating((v) => !v)}
          aria-label="新建收藏夹"
        >
          ＋
        </button>
      </div>

      <div className="space-y-0.5">
        <div className={itemCls(props.selected === "favorites")} onClick={() => props.onSelect("favorites")}>
          <span>⭐ 收藏</span>
          <span className="text-xs text-violet-400">{props.counts.favorites}</span>
        </div>
        <div className={itemCls(props.selected === "unfiled")} onClick={() => props.onSelect("unfiled")}>
          <span>📁 未分类</span>
          <span className="text-xs text-violet-400">{props.counts.unfiled}</span>
        </div>

        {props.folders.map((f) =>
          renamingId === f.id ? (
            <div key={f.id} className="flex items-center gap-1 px-1 py-1">
              <input
                autoFocus
                maxLength={40}
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && commitRename()}
                className="flex-1 rounded border border-amber-400/50 bg-night-2/60 px-2 py-1 text-xs text-ink outline-none"
              />
              <button onClick={commitRename} className="text-amber-300 hover:text-amber-200" disabled={busy}>✓</button>
            </div>
          ) : (
            <div key={f.id} className={`group ${itemCls(props.selected === f.id)}`} onClick={() => props.onSelect(f.id)}>
              <span className="truncate">🗂 {f.name}</span>
              <span className="flex items-center gap-1.5">
                <span className="text-xs text-violet-400">{props.counts.byFolder[f.id] ?? 0}</span>
                <button
                  className="text-ink-soft/50 opacity-0 transition hover:text-amber-300 focus-visible:opacity-100 group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    startRename(f);
                  }}
                  aria-label="重命名"
                >
                  ✏️
                </button>
                <button
                  className="text-ink-soft/50 hover:text-red-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleting(f);
                  }}
                  aria-label="删除收藏夹"
                >
                  🗑
                </button>
              </span>
            </div>
          ),
        )}
      </div>

      {creating ? (
        <div className="mt-2 flex items-center gap-1">
          <input
            autoFocus
            maxLength={40}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="收藏夹名称（≤40 字）"
            className="flex-1 rounded border border-amber-400/50 bg-night-2/60 px-2 py-1 text-xs text-ink outline-none"
          />
          <button onClick={create} className="text-amber-300 hover:text-amber-200" disabled={busy}>✓</button>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!deleting}
        title="删除收藏夹"
        message={`确定删除「${deleting?.name ?? ""}」吗？其中的截图不会被删除，只会移出该收藏夹。`}
        danger
        confirmText="删除"
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
