import { DOC_TYPES, type DocType, type Shot } from "@snaprevive/shared";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

export function EditShotDialog(props: {
  open: boolean;
  shot: Shot | null;
  onClose: () => void;
  onSave: (shot: Shot, patch: { title: string; tags: string[]; docType: DocType }) => void;
}) {
  const [title, setTitle] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [docType, setDocType] = useState<DocType>("其他");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (props.shot && props.open) {
      setTitle(props.shot.title);
      setTags([...props.shot.tags]);
      setTagInput("");
      setDocType(props.shot.docType);
    }
  }, [props.shot, props.open]);

  if (!props.shot) return null;

  const addTag = () => {
    const next = tagInput.trim().slice(0, 20);
    if (next && tags.length < 20 && !tags.includes(next)) setTags([...tags, next]);
    setTagInput("");
  };

  const save = async () => {
    if (!props.shot) return;
    // 用户可能打完标签直接点保存，onBlur 的 setState 还没进入当前闭包，这里补一次
    const pending = tagInput.trim().slice(0, 20);
    const finalTags =
      pending && tags.length < 20 && !tags.includes(pending) ? [...tags, pending] : tags;
    setSaving(true);
    try {
      await props.onSave(props.shot, { title: title.trim().slice(0, 100), tags: finalTags, docType });
      props.onClose();
    } catch {
      // 保存失败时保持弹窗打开，错误提示由调用方负责
    } finally {
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog open={props.open} title="编辑截图信息" onCancel={props.onClose} onConfirm={save} confirmText="保存" loading={saving}>
      <div className="space-y-3">
        <div>
          <label className="label-display block text-xs text-violet-300">标题</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-lg border border-violet-500/30 bg-night-2/60 px-3 py-2 text-sm text-ink outline-none focus:border-amber-400/60"
            placeholder="给这张截图起个名字"
          />
        </div>
        <div>
          <label className="label-display block text-xs text-violet-300">文档类型</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocType)}
            className="mt-1 w-full rounded-lg border border-violet-500/30 bg-night-2/60 px-3 py-2 text-sm text-ink outline-none focus:border-amber-400/60"
          >
            {DOC_TYPES.map((d) => (
              <option key={d} value={d} className="bg-night-3">
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-display block text-xs text-violet-300">标签</label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-xs text-amber-300"
              >
                #{t}
                <button
                  type="button"
                  onClick={() => setTags(tags.filter((x) => x !== t))}
                  className="text-amber-300/70 hover:text-amber-200"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag();
              }
            }}
            onBlur={addTag}
            placeholder="输入标签后回车 / 逗号添加"
            className="mt-1.5 w-full rounded-lg border border-violet-500/30 bg-night-2/60 px-3 py-2 text-sm text-ink outline-none focus:border-amber-400/60"
          />
        </div>
      </div>
    </ConfirmDialog>
  );
}
