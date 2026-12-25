import { DOC_TYPE_KEYWORDS } from "@snaprevive/shared";
import { parseTimeHint } from "./timeHint";
import type { IndexedShot } from "./types";

export function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function ngrams(text: string, n = 2): string[] {
  const clean = text.replace(/[\s，。！？、,.!?;；:："'“”‘’（）()【】\[\]]/g, "");
  const result = new Set<string>();
  for (let i = 0; i + n <= clean.length; i++) {
    result.add(clean.slice(i, i + n));
  }
  return [...result];
}

function countHits(text: string, terms: string[]): number {
  let hits = 0;
  for (const term of terms) {
    if (term && text.includes(term)) hits++;
  }
  return hits;
}

/**
 * 词法分：标题/标签权重 3，摘要/实体 2，正文 1，再按查询词数量归一。
 */
export function lexicalScore(query: string, shot: IndexedShot): number {
  const terms = ngrams(query, 2);
  if (terms.length === 0) return 0;

  const titleHits = countHits(shot.title, terms);
  const tagHits = countHits(shot.tags.join(" "), terms);
  const summaryHits = countHits(shot.summary, terms);
  const entityHits = countHits(shot.entities.map((e) => e.value).join(" "), terms);
  const ocrHits = countHits(shot.ocrText, terms);

  const score = (titleHits * 3 + tagHits * 3 + summaryHits * 2 + entityHits * 2 + ocrHits) / (terms.length * 3);
  return Math.min(1, score);
}

function typeScore(query: string, shot: IndexedShot): number {
  if (query.includes(shot.docType)) return 1;
  return DOC_TYPE_KEYWORDS[shot.docType].some((keyword) => query.includes(keyword)) ? 1 : 0;
}

function recencyScore(capturedAt: string, now: Date): number {
  const days = (now.getTime() - new Date(capturedAt).getTime()) / 86400000;
  return 1 - Math.min(Math.max(days, 0) / 365, 1);
}

function inRange(date: string | null, from: string, to: string): boolean {
  if (!date) return false;
  return date >= from && date <= to;
}

export interface RankedShot {
  shot: IndexedShot;
  score: number;
}

export function fuse(
  query: string,
  queryEmbedding: number[] | null,
  shots: IndexedShot[],
  now = new Date(),
): RankedShot[] {
  const hint = parseTimeHint(query, now);
  // 时间词是硬过滤：查询“上个月”就不再让其他月份的高分结果混进来
  const scoped = hint
    ? shots.filter(
        (shot) =>
          inRange(shot.contentTime, hint.from, hint.to) ||
          inRange(shot.capturedAt.slice(0, 10), hint.from, hint.to),
      )
    : shots;

  const ranked = scoped.map((shot) => {
    const vector = queryEmbedding ? cosine(queryEmbedding, shot.embedding) : 0;
    const lexical = lexicalScore(query, shot);
    const type = typeScore(query, shot);
    const recency = recencyScore(shot.capturedAt, now);

    const score = 0.6 * vector + 0.2 * lexical + 0.1 * recency + 0.1 * type;
    return { shot, score };
  });

  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * 从查询中提取能在结果里命中的短词，用于前端高亮。
 */
export function highlightTerms(query: string, shots: IndexedShot[]): string[] {
  const candidates = ngrams(query, 2)
    .concat(ngrams(query, 3))
    .filter((term) => term.length >= 2);

  const corpus = shots.map((s) => `${s.title}\n${s.summary}\n${s.ocrText}`).join("\n");
  const found = candidates.filter((term) => corpus.includes(term));
  return [...new Set(found)].sort((a, b) => b.length - a.length).slice(0, 5);
}
