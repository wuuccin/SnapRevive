import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLibrary } from "../library";

/** 可点击的水晶球：点击展开快捷操作（上传 / 随机唤醒 / 搜索） */
export function CrystalMenu({ children }: { children: ReactNode }) {
  const { shots, refresh } = useLibrary();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const close = () => setOpen(false);

  // 点击外部 / 按 Esc 关闭（外层有 transform 动画，fixed 遮罩不可靠，改用 document 监听）
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pickUpload() {
    close();
    fileRef.current?.click();
  }

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;
    try {
      await api.upload(files);
      await refresh();
      navigate("/overview");
    } catch (e) {
      window.alert((e as Error).message);
    }
  }

  function randomWake() {
    const done = shots.filter((shot) => shot.status === "done");
    if (done.length === 0) {
      window.alert("水晶球里还没有可唤醒的记忆，先投入一张截图吧");
      return;
    }
    const pick = done[Math.floor(Math.random() * done.length)]!;
    close();
    navigate(`/s/${pick.id}`);
  }

  function focusSearch() {
    close();
    navigate("/");
    window.setTimeout(() => {
      document.getElementById("search-input")?.focus();
    }, 80);
  }

  return (
    <div ref={rootRef} className="relative flex flex-col items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="唤醒水晶球"
        aria-expanded={open}
        className="group/crystal inline-flex items-center justify-center rounded-full outline-none transition duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-amber-300/60 active:scale-95"
      >
        {children}
      </button>

      {open ? (
        <div className="absolute left-1/2 top-full z-40 mt-2 w-44 -translate-x-1/2 rounded-xl border border-violet-500/30 bg-[rgba(20,14,38,0.97)] p-1.5 shadow-lift backdrop-blur-md">
          <button type="button" className="card-menu-item" onClick={pickUpload}>
            🖼 上传新截图
          </button>
          <button type="button" className="card-menu-item" onClick={randomWake}>
            ✨ 随机唤醒一颗
          </button>
          <button type="button" className="card-menu-item" onClick={focusSearch}>
            🔍 念咒搜索
          </button>
        </div>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          void handleFiles(files);
        }}
      />
    </div>
  );
}
