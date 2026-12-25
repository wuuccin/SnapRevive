import type { Shot, ShotPatch } from "@snaprevive/shared";
import { useState } from "react";
import { api } from "../api";
import { useLibrary } from "../library";
import { useToast } from "../toast";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditShotDialog } from "./EditShotDialog";
import { ShotGrid } from "./ShotGrid";

/** 截图网格 + 收藏/编辑/移入收藏夹/复制/删除的完整交互 */
export function LibraryGrid(props: {
  shots: Shot[];
  query?: string;
  reasons?: Record<string, string>;
  highlights?: Record<string, string[]>;
  rail?: boolean;
  onPickQuery?: (query: string) => void;
  onShotDeleted?: (id: string) => void;
}) {
  const { folders, refresh } = useLibrary();
  const { notify } = useToast();
  const [editing, setEditing] = useState<Shot | null>(null);
  const [deleting, setDeleting] = useState<Shot | null>(null);

  async function toggleFavorite(shot: Shot) {
    try {
      await api.setFavorite(shot.id, !shot.isFavorited);
      await refresh();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  }

  async function moveToFolder(shot: Shot, folderId: string | null) {
    try {
      await api.moveToFolder(shot.id, folderId);
      await refresh();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  }

  async function saveEdit(shot: Shot, patch: ShotPatch) {
    try {
      await api.updateShot(shot.id, patch);
      await refresh();
    } catch (e) {
      notify((e as Error).message, "error");
      // 抛给 EditShotDialog：保存失败时保持弹窗打开，避免用户输入丢失
      throw e;
    }
  }

  async function copy(shot: Shot) {
    try {
      const result = await api.copyImage(shot.id);
      notify(result === "clipboard" ? "已复制到剪贴板" : "剪贴板不可用，已改为下载图片", "success");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.deleteShot(deleting.id);
      props.onShotDeleted?.(deleting.id);
      setDeleting(null);
      await refresh();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  }

  return (
    <>
      <ShotGrid
        shots={props.shots}
        query={props.query}
        reasons={props.reasons}
        highlights={props.highlights}
        rail={props.rail}
        onPickQuery={props.onPickQuery}
        folders={folders}
        onToggleFavorite={toggleFavorite}
        onEdit={setEditing}
        onMoveToFolder={moveToFolder}
        onCopy={copy}
        onDelete={setDeleting}
      />
      <EditShotDialog
        open={Boolean(editing)}
        shot={editing}
        onClose={() => setEditing(null)}
        onSave={saveEdit}
      />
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
    </>
  );
}
