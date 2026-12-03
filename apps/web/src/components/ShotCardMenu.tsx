import type { Folder, Shot } from "@snaprevive/shared";
import { useState } from "react";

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

  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const close = () => {
    setOpen(false);
    setFolderOpen(false);
  };

  return (
    <div className="card-menu" onClick={stop}>
      <button
        className="card-menu-btn"
        onClick={(e) => {
          stop(e);
          setOpen((v) => !v);
        }}
        aria-label="操作"
      >
        ⋮
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-20" onClick={close} />
          <div className="card-menu-popup" onClick={stop}>
            <button
              className="card-menu-item"
              onClick={() => {
                props.onToggleFavorite(props.shot);
                close();
              }}
            >
              {props.shot.isFavorited ? "★ 取消收藏" : "☆ 收藏"}
            </button>
            <button
              className="card-menu-item"
              onClick={() => {
                props.onEdit(props.shot);
                close();
              }}
            >
              ✏️ 编辑信息
            </button>

            <div
              className="card-menu-item"
              onClick={(e) => {
                stop(e);
                setFolderOpen((v) => !v);
              }}
            >
              📁 移入收藏夹 {folderOpen ? "▴" : "▸"}
            </div>
            {folderOpen ? (
              <div className="mt-0.5 space-y-0.5 border-t border-violet-500/15 pt-1">
                <button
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
              className="card-menu-item"
              onClick={() => {
                props.onCopy(props.shot);
                close();
              }}
            >
              📋 复制图片
            </button>
            <button
              className="card-menu-item danger"
              onClick={() => {
                props.onDelete(props.shot);
                close();
              }}
            >
              🗑 删除
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
