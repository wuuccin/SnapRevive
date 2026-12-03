import { useEffect, type ReactNode } from "react";

export function ConfirmDialog(props: {
  open: boolean;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!props.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") props.onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props.open, props.onCancel]);

  if (!props.open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-night-3/70 p-4 backdrop-blur-sm"
      onClick={props.onCancel}
    >
      <div
        className="panel w-full max-w-sm animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="label-display gold-text text-lg">{props.title}</h3>
        {props.message ? (
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{props.message}</p>
        ) : null}
        {props.children}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={props.onCancel} disabled={props.loading}>
            {props.cancelText ?? "取消"}
          </button>
          <button
            className={props.danger ? "btn-danger" : "btn-primary"}
            onClick={props.onConfirm}
            disabled={props.loading}
          >
            {props.loading ? "处理中…" : props.confirmText ?? "确认"}
          </button>
        </div>
      </div>
    </div>
  );
}
