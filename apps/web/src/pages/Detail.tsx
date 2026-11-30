import type { Shot } from "@snaprevive/shared";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { splitByTerms } from "../highlight";

export default function Detail() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const query = search.get("q") ?? "";
  const [shot, setShot] = useState<Shot | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    api.getShot(id).then(setShot).catch((err) => setError(String(err)));
  }, [id]);

  if (error) return <div className="p-6 text-sm text-red-600">{error}</div>;
  if (!shot) return <div className="p-6 text-sm text-zinc-500">加载中…</div>;

  const terms = query ? [query] : [];

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Link to="/" className="text-sm text-emerald-600">← 返回工作台</Link>

      <div className="grid gap-4 md:grid-cols-2">
        <img
          src={api.imageUrl(shot.id)}
          alt={shot.title}
          className="w-full rounded-xl border border-zinc-200 bg-white object-contain"
        />

        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
          <h1 className="text-base font-semibold">{shot.title}</h1>
          <p className="text-sm text-zinc-600">{shot.summary}</p>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-zinc-500">分类</dt><dd>{shot.docType}</dd>
            <dt className="text-zinc-500">内容时间</dt><dd>{shot.contentTime ?? "未识别"}</dd>
            <dt className="text-zinc-500">地点</dt><dd>{shot.location ?? "未识别"}</dd>
            <dt className="text-zinc-500">保存时间</dt><dd>{shot.capturedAt.slice(0, 10)}</dd>
          </dl>

          <div className="flex flex-wrap gap-1">
            {shot.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs text-zinc-500">
                {tag}
              </span>
            ))}
          </div>

          <div>
            <div className="mb-1 text-xs text-zinc-500">关键实体</div>
            <ul className="space-y-1 text-sm">
              {shot.entities.map((entity, index) => (
                <li key={index}>
                  <span className="text-zinc-400">{entity.type}</span> {entity.value}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-medium">截图全文</h2>
        <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-700">
          {splitByTerms(shot.ocrText, terms).map((segment, index) => (
            <span key={index} className={segment.hit ? "bg-emerald-100 text-emerald-800" : undefined}>
              {segment.text}
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
