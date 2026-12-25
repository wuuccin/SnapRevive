import type { Folder, Shot } from "@snaprevive/shared";
import { useEffect, useRef, useState } from "react";

export function ShotCardMenu(props: {
  shot: Shot;
  folders: Folder[];
  onToggleFavorite: (shot: Shot) => void;
  onEdit: (shot: Shot) => void;
  onMoveToFolder: (shot: Shot, folderId: string | null) => void;
  onCopy: (shot: Shot) => void;
  onDelete: (shot: Shot) => void;
}) {
  const [open, setOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const close = () => {
    setOpen(false);
    setFolderOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="card-menu" onClick={stop}>
      <button
        className="card-menu-btn"
        onClick={(e) => {
          stop(e);
          setOpen((v) => !v);
        }}
        aria-label="操作"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        ⋮
      </button>
      {open ? (
          <div className="card-menu-popup" role="menu" onClick={stop}>
            <button
              role="menuitem"
              className="card-menu-item"
              onClick={() => {
                props.onToggleFavorite(props.shot);
                close();
              }}
            >
              {props.shot.isFavorited ? "★ 取消收藏" : "☆ 收藏"}
            </button>
            <button
              role="menuitem"
              className="card-menu-item"
              onClick={() => {
                props.onEdit(props.shot);
                close();
              }}
            >
              ✏️ 编辑信息
            </button>

            <button
              type="button"
              role="menuitem"
              aria-expanded={folderOpen}
              className="card-menu-item"
              onClick={(e) => {
                stop(e);
                setFolderOpen((v) => !v);
              }}
            >
              📁 移入收藏夹 {folderOpen ? "▴" : "▸"}
            </button>
            {folderOpen ? (
              <div className="mt-0.5 space-y-0.5 border-t border-violet-500/15 pt-1">
                <button
                  role="menuitem"
                  className="card-menu-item"
                  onClick={() => {
                    props.onMoveToFolder(props.shot, null);
                    close();
                  }}
                >
                  {props.shot.folderId == null ? "✓ " : ""}未分类
                </button>
                {props.folders.map((f) => (
                  <button
                    key={f.id}
                    role="menuitem"
                    className="card-menu-item"
                    onClick={() => {
                      props.onMoveToFolder(props.shot, f.id);
                      close();
                    }}
                  >
                    {props.shot.folderId === f.id ? "✓ " : ""}
                    {f.name}
                  </button>
                ))}
                {props.folders.length === 0 ? (
                  <div className="px-2 py-1 text-xs text-ink-soft/60">暂无收藏夹</div>
                ) : null}
              </div>
            ) : null}

            <div className="my-1 border-t border-violet-500/15" />
            <button
              role="menuitem"
              className="card-menu-item"
              onClick={() => {
                props.onCopy(props.shot);
                close();
              }}
            >
              📋 复制图片
            </button>
            <button
              role="menuitem"
              className="card-menu-item danger"
              onClick={() => {
                props.onDelete(props.shot);
                close();
              }}
            >
              🗑 删除
            </button>
          </div>
      ) : null}
    </div>
  );
}
