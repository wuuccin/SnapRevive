import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

/** 新建 / 重命名标签的输入弹窗 */
export function TagDialog(props: {
  open: boolean;
  mode: "create" | "rename";
  initialValue?: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (props.open) {
      setValue(props.initialValue ?? "");
      setBusy(false);
    }
  }, [props.open, props.initialValue]);

  const normalized = value.trim().replace(/^#+/, "").trim();
  const valid = normalized.length > 0 && normalized.length <= 20;

  async function submit() {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await props.onSubmit(normalized);
      props.onClose();
    } catch {
      // 失败提示由调用方负责，弹窗保持打开避免输入丢失
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={props.open}
      title={props.mode === "rename" ? "重命名标签" : "新建标签"}
      confirmText={props.mode === "rename" ? "保存" : "创建"}
      loading={busy}
      onCancel={props.onClose}
      onConfirm={() => void submit()}
    >
      <div className="mt-3">
        <label className="label-display block text-xs text-violet-300">标签名称</label>
        <div className="mt-1 flex items-center rounded-lg border border-violet-500/30 bg-night-2/60 px-3 transition focus-within:border-amber-400/60">
          <span className="text-sm text-violet-400/70">#</span>
          <input
            value={value}
            maxLength={20}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder="例如 报销、工作、旅行"
            className="w-full bg-transparent py-2 pl-1 text-sm text-ink outline-none placeholder:text-violet-400/50"
          />
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-violet-400/60">
          {props.mode === "rename"
            ? "改名后，所有带这个标签的截图会同步更新。"
            : "1–20 个字符；创建后可随时改名或删除。"}
        </p>
      </div>
    </ConfirmDialog>
  );
}
