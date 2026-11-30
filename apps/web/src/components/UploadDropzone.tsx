import { useRef } from "react";

export function UploadDropzone(props: { onFiles: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        props.onFiles([...event.dataTransfer.files]);
      }}
      className="flex items-center justify-between rounded-xl border-2 border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-500"
    >
      <span>把截图拖到这里，或</span>
      <button
        onClick={() => inputRef.current?.click()}
        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white"
      >
        选择文件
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
