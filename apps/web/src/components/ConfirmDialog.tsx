import { useEffect, useId, useRef, type ReactNode } from "react";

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
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const cancelRef = useRef(props.onCancel);
  const loadingRef = useRef(Boolean(props.loading));
  cancelRef.current = props.onCancel;
  loadingRef.current = Boolean(props.loading);

  useEffect(() => {
    if (!props.open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      panel
        .querySelector<HTMLElement>("input, select, textarea, button:not([disabled])")
        ?.focus();
    }, 0);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!loadingRef.current) cancelRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = [
        ...panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      restoreRef.current?.focus();
    };
  }, [props.open]);

  if (!props.open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-night-3/70 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!props.loading) props.onCancel();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="panel w-full max-w-sm animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={titleId} className="label-display gold-text text-lg">
          {props.title}
        </h3>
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
