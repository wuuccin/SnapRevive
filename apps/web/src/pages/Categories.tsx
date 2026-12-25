import { useState } from "react";
import { api } from "../api";
import { CategoryBars } from "../components/CategoryBars";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { LibraryGrid } from "../components/LibraryGrid";
import { LoadMore } from "../components/LoadMore";
import { TagCloud } from "../components/TagCloud";
import { TagDialog } from "../components/TagDialog";
import { useLibrary } from "../library";
import { useToast } from "../toast";

export default function Categories() {
  const { shots, counts, refresh } = useLibrary();
  const { notify } = useToast();
  const [type, setType] = useState("全部");
  const [tag, setTag] = useState<string | null>(null);
  const [tagDialog, setTagDialog] = useState<{ mode: "create" | "rename"; name: string } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const visible = shots.filter(
    (shot) => (type === "全部" || shot.docType === type) && (!tag || shot.tags.includes(tag)),
  );

  async function submitTag(name: string) {
    if (!tagDialog) return;
    try {
      if (tagDialog.mode === "rename") {
        await api.renameTag(tagDialog.name, name);
        if (tag === tagDialog.name) setTag(name);
        notify(`已重命名为 #${name}`, "success");
      } else {
        await api.createTag(name);
        notify(`已新建标签 #${name}`, "success");
      }
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
      // 抛回 TagDialog，保持弹窗打开
      throw error;
    }
  }

  async function confirmDeleteTag() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.deleteTag(deleting);
      if (tag === deleting) setTag(null);
      notify(`已删除标签 #${deleting}`, "success");
      setDeleting(null);
      await refresh();
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">截图分类</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="panel p-4">
          <CategoryBars byDocType={counts.byDocType} value={type} onChange={setType} />
        </div>
        <div className="panel p-4">
          <TagCloud
            byTag={counts.byTag}
            customTags={counts.customTags}
            active={tag}
            onPick={(t) => setTag(tag === t ? null : t)}
            onCreate={() => setTagDialog({ mode: "create", name: "" })}
            onRename={(t) => setTagDialog({ mode: "rename", name: t })}
            onDelete={setDeleting}
          />
        </div>
      </div>
      {tag ? (
        <button className="chip" onClick={() => setTag(null)}>
          标签 #{tag} ✕
        </button>
      ) : null}
      <LibraryGrid shots={visible} />
      <LoadMore />

      <TagDialog
        open={tagDialog !== null}
        mode={tagDialog?.mode ?? "create"}
        initialValue={tagDialog?.name ?? ""}
        onClose={() => setTagDialog(null)}
        onSubmit={submitTag}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="删除标签？"
        danger
        confirmText="删除"
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDeleteTag()}
      >
        标签 #{deleting} 会从所有截图中移除，截图本身不会被删除。
      </ConfirmDialog>
    </div>
  );
}
