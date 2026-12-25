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
import { useToast } from "../toast";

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
  const [retrying, setRetrying] = useState(false);
  const { notify } = useToast();

  const reload = () => {
    if (!id) return;
    api
      .getShot(id)
      .then((next) => {
        setShot(next);
        setError("");
      })
      .catch((err) => setError((err as Error).message));
  };

  useEffect(() => {
    if (!id) return;
    api
      .getShot(id)
      .then((next) => {
        setShot(next);
        setError("");
      })
      .catch((err) => setError((err as Error).message));
    api.listFolders().then((res) => setFolders(res.folders)).catch(() => undefined);
  }, [id]);

  const parsing = shot?.status === "pending" || shot?.status === "processing";

  // 解析中的截图在详情页也要自动刷新，否则会一直停在“显现中”
  useEffect(() => {
    if (!id || !parsing) return;
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      if (ticks > 120) {
        clearInterval(timer);
        return;
      }
      api.getShot(id).then(setShot).catch(() => undefined);
    }, 1500);
    return () => clearInterval(timer);
  }, [id, parsing]);

  const handleToggleFavorite = async (s: Shot) => {
    try {
      await api.setFavorite(s.id, !s.isFavorited);
      reload();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const handleMoveToFolder = async (s: Shot, folderId: string | null) => {
    try {
      await api.moveToFolder(s.id, folderId);
      reload();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const handleSaveEdit = async (s: Shot, patch: ShotPatch) => {
    try {
      await api.updateShot(s.id, patch);
      setEditing(false);
      reload();
    } catch (e) {
      notify((e as Error).message, "error");
      // 抛给 EditShotDialog：失败时保持弹窗打开
      throw e;
    }
  };
  const handleCopy = async (s: Shot) => {
    try {
      const result = await api.copyImage(s.id);
      notify(result === "clipboard" ? "已复制到剪贴板" : "剪贴板不可用，已改为下载图片", "success");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const handleRetry = async (s: Shot) => {
    setRetrying(true);
    try {
      await api.retryShot(s.id);
      reload();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setRetrying(false);
    }
  };
  const confirmDelete = async () => {
    if (!shot) return;
    try {
      await api.deleteShot(shot.id);
      navigate("/");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  if (error) {
    return (
      <div className="p-6">
        <Link to="/" className="text-base text-amber-300 hover:text-amber-200">← 返回魔法工作台</Link>
        <p className="mt-3 text-base text-danger">{error}</p>
      </div>
    );
  }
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

      {shot.status === "failed" ? (
        <div className="panel flex items-center justify-between gap-3 border-red-400/40 p-3 text-sm">
          <span className="text-danger">识别失败：{shot.error ?? "未知原因"}</span>
          <button
            type="button"
            className="chip min-w-[5.5rem] shrink-0 disabled:opacity-50"
            disabled={retrying}
            onClick={() => handleRetry(shot)}
          >
            {retrying ? "重试中…" : "重试识别"}
          </button>
        </div>
      ) : null}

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
    {/* 详情页没有侧栏，固定一个回到工作台的入口，滚到任何位置都能回去 */}
    <Link
      to="/"
      aria-label="回到工作台"
      title="回到工作台"
      className="fixed bottom-5 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-violet-400/35 bg-night-2/90 text-violet-200 shadow-[0_0_26px_-6px_rgba(139,92,246,0.85)] backdrop-blur transition hover:border-amber-300/60 hover:text-amber-200"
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
        <path d="M4 10.5 12 4l8 6.5" />
        <path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5" />
        <path d="M10 20v-5h4v5" />
      </svg>
    </Link>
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
