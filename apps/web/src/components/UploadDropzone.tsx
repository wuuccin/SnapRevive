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
      className={`flex items-center justify-between rounded-xl border-2 border-dashed px-6 py-10 transition ${
        dragging
          ? "border-amber-400 bg-violet-500/15 shadow-lift"
          : "border-violet-500/25 bg-night-2/50 hover:border-violet-500 hover:bg-night-2/70"
      }`}
    >
      <div className="flex items-center gap-4 text-xl text-violet-300">
        <svg
          className="h-10 w-10 text-violet-300"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3c-2 2-2 4-2 4h-3a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3s0-2-2-4z" />
          <path d="M9 14h6" />
          <path d="M12 11v6" />
        </svg>
        <span>{dragging ? "松手唤醒记忆…" : "把截图投入水晶球，或"}</span>
      </div>
      <button
        onClick={() => inputRef.current?.click()}
        className="rounded-lg bg-violet-600 px-6 py-3 text-lg font-medium text-white transition hover:bg-violet-700 hover:shadow-[0_0_20px_-5px_rgba(139,92,246,0.7)] active:scale-[0.98]"
      >
        选择水晶
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => props.onFiles([...(event.target.files ?? [])])}
      />
    </div>
  );
}
