import { useRef, useState } from "react";

export function UploadDropzone(props: { onFiles: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        props.onFiles([...event.dataTransfer.files]);
      }}
      className={`flex flex-col gap-3 rounded-xl border border-dashed px-4 py-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
        dragging
          ? "border-amber-400/70 bg-amber-400/[0.08] shadow-[0_0_36px_-14px_rgba(251,191,36,0.8)]"
          : "border-violet-500/20 bg-night/25 hover:border-violet-400/50 hover:bg-night/40"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
            dragging
              ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
              : "border-violet-500/25 bg-violet-500/10 text-violet-300"
          }`}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 3c-2 2-2 4-2 4h-3a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3s0-2-2-4z" />
            <path d="M9 14h6" />
            <path d="M12 11v6" />
          </svg>
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm text-ink-soft">
            {dragging ? "松手，让它沉入水晶球…" : "把截图拖到这里，或"}
          </div>
          <div className="hidden text-xs text-violet-400/55 sm:block">
            支持 PNG / JPG / WebP / GIF，可一次投入多张
          </div>
        </div>
      </div>
      <button
        onClick={() => inputRef.current?.click()}
        className="shrink-0 rounded-lg bg-violet-600/90 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 hover:shadow-[0_0_22px_-6px_rgba(139,92,246,0.8)] active:scale-[0.98]"
      >
        选择水晶
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // 允许再次选择同一张图，否则 onChange 不会触发
          event.target.value = "";
          props.onFiles(files);
        }}
      />
    </div>
  );
}
