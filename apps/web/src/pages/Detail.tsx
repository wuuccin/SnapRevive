import type { Folder, Shot, ShotPatch } from "@snaprevive/shared";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DecorativeStickers } from "../components/DecorativeStickers";
import { EditShotDialog } from "../components/EditShotDialog";
import { ShotCardMenu } from "../components/ShotCardMenu";
import { splitByTerms } from "../highlight";
import { MouseParticleField } from "../components/MouseParticleField";

export default function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const query = search.get("q") ?? "";
  const [shot, setShot] = useState<Shot | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const reload = () => {
    if (!id) return;
    api.getShot(id).then(setShot).catch((err) => setError(String(err)));
  };

  useEffect(() => {
    if (!id) return;
    api.getShot(id).then(setShot).catch((err) => setError(String(err)));
    api.listFolders().then((res) => setFolders(res.folders)).catch(() => undefined);
  }, [id]);

  const notify = (msg: string) => window.alert(msg);

  const handleToggleFavorite = async (s: Shot) => {
    try {
      await api.setFavorite(s.id, !s.isFavorited);
      reload();
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const handleMoveToFolder = async (s: Shot, folderId: string | null) => {
    try {
      await api.moveToFolder(s.id, folderId);
      reload();
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const handleSaveEdit = async (s: Shot, patch: ShotPatch) => {
    try {
      await api.updateShot(s.id, patch);
      setEditing(false);
      reload();
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const handleCopy = async (s: Shot) => {
    try {
      await api.copyImage(s.id);
      notify("已复制到剪贴板");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const confirmDelete = async () => {
    if (!shot) return;
    try {
      await api.deleteShot(shot.id);
      navigate("/");
    } catch (e) {
      notify((e as Error).message);
    }
  };

  if (error) return <div className="p-6 text-base text-danger">{error}</div>;
  if (!shot) return <div className="p-6 text-base text-ink-soft">水晶正在显现…</div>;

  const terms = query ? [query] : [];

  return (
    <>
    <MouseParticleField />
    <DecorativeStickers />
    <div className="relative z-10 mx-auto max-w-5xl space-y-4 p-5">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1 text-base text-amber-300 transition hover:text-amber-200">
          ← 返回魔法工作台
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel group relative overflow-hidden p-2">
          <img
            src={api.imageUrl(shot.id)}
            alt={shot.title}
            className="h-full w-full rounded-lg bg-violet-950/40 object-contain"
          />
          <ShotCardMenu
            shot={shot}
            folders={folders}
            onToggleFavorite={handleToggleFavorite}
            onEdit={() => setEditing(true)}
            onMoveToFolder={handleMoveToFolder}
            onCopy={handleCopy}
            onDelete={() => setDeleting(true)}
          />
        </div>

        <div className="panel space-y-3.5 p-5">
          <h1 className="label-display text-2xl gold-text">
            {shot.isFavorited ? <span className="mr-1 text-amber-300">⭐</span> : null}
            {shot.title}
          </h1>
          <p className="text-base leading-relaxed text-ink-soft">{shot.summary}</p>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-2 text-base">
            <dt className="text-ink-soft">分类</dt>
            <dd>
              <span className="chip">{shot.docType}</span>
            </dd>
            <dt className="text-ink-soft">内容时间</dt>
            <dd className="text-ink">{shot.contentTime ?? "未识别"}</dd>
            <dt className="text-ink-soft">地点</dt>
            <dd className="text-ink">{shot.location ?? "未识别"}</dd>
            <dt className="text-ink-soft">保存时间</dt>
            <dd className="text-ink">{shot.capturedAt.slice(0, 10)}</dd>
          </dl>

          <div className="flex flex-wrap gap-1.5">
            {shot.tags.map((tag) => (
              <span key={tag} className="chip">#{tag}</span>
            ))}
          </div>

          <div>
            <div className="mb-1.5 label-display text-sm uppercase tracking-wider text-violet-300/90">关键实体</div>
            <ul className="space-y-1.5 text-base">
              {shot.entities.length === 0 ? (
                <li className="text-violet-400/70">无</li>
              ) : (
                shot.entities.map((entity, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-violet-400/70">{entity.type}</span>
                    <span className="text-ink">{entity.value}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>

      <section className="panel p-5">
        <h2 className="label-display mb-3 text-lg text-ink">水晶原文</h2>
        <p className="whitespace-pre-wrap text-base leading-7 text-ink-soft">
          {splitByTerms(shot.ocrText, terms).map((segment, index) => (
            <span
              key={index}
              className={segment.hit ? "rounded bg-amber-400/30 px-0.5 text-amber-300" : undefined}
            >
              {segment.text}
            </span>
          ))}
        </p>
      </section>
    </div>
    <EditShotDialog open={editing} shot={editing ? shot : null} onClose={() => setEditing(false)} onSave={handleSaveEdit} />
    <ConfirmDialog
      open={deleting}
      title="删除这张截图？"
      danger
      confirmText="删除"
      onConfirm={confirmDelete}
      onCancel={() => setDeleting(false)}
    >
      删除后图片文件会一并清除，且无法恢复。
      <div className="mt-1 truncate text-sm text-ink-soft">「{shot.title || shot.filename}」</div>
    </ConfirmDialog>
    </>
  );
}
