import type { SearchHit, SearchResponse } from "@snaprevive/shared";
import { fuse, highlightTerms } from "../lib/search";
import type { RerankOutcome } from "../lib/rerank";
import type { IndexedShot } from "../lib/types";

export interface SearchDeps {
  loadShots: (sessionId: string) => Promise<IndexedShot[]>;
  embed: (texts: string[]) => Promise<number[][]>;
  rerank: (
    query: string,
    candidates: Array<
      Pick<IndexedShot, "id" | "title" | "summary" | "docType" | "contentTime" | "entities" | "tags" | "ocrText">
    >,
  ) => Promise<RerankOutcome | null>;
  preset?: (query: string) => SearchResponse | null;
}

function pickHighlights(terms: string[], shot: IndexedShot): string[] {
  const corpus = `${shot.title}\n${shot.summary}\n${shot.ocrText}`;
  return terms.filter((term) => corpus.includes(term)).slice(0, 3);
}

export function createSearchService(deps: SearchDeps) {
  return async function search(sessionId: string, query: string): Promise<SearchResponse> {
    const shots = await deps.loadShots(sessionId);
    if (shots.length === 0) {
      return { results: [], total: 0, hasMore: false, degraded: false, mode: "hybrid", answer: null };
    }

    let queryEmbedding: number[] | null = null;
    try {
      queryEmbedding = (await deps.embed([query]))[0] ?? null;
    } catch {
      queryEmbedding = null;
    }

    const fused = fuse(query, queryEmbedding, shots);
    const candidates = fused.slice(0, 20);
    const terms = highlightTerms(query, candidates.map((r) => r.shot));

    // 先为 top-20 建完整候选池，否则重排只能在前 5 名内换顺序
    const pool: SearchHit[] = candidates.map(({ shot, score }) => ({
      id: shot.id,
      score,
      reason: "",
      highlights: pickHighlights(terms, shot),
    }));

    let items: SearchHit[] = pool.slice(0, 20);
    let answer: string | null = null;

    const rearranged = await deps.rerank(
      query,
      candidates.map(({ shot: s }) => ({
        id: s.id, title: s.title, summary: s.summary, docType: s.docType,
        contentTime: s.contentTime, entities: s.entities, tags: s.tags, ocrText: s.ocrText,
      })),
    );

    if (rearranged) {
      answer = rearranged.answer;
      const byId = new Map(pool.map((item) => [item.id, item]));
      const ordered: SearchHit[] = [];
      for (const item of rearranged.items) {
        const base = byId.get(item.id);
        if (!base) continue;
        byId.delete(item.id);
        ordered.push({ ...base, score: item.score, reason: item.reason });
      }
      for (const leftover of byId.values()) ordered.push(leftover);
      items = ordered.slice(0, 20);
    } else if (!queryEmbedding && deps.preset) {
      const preset = deps.preset(query);
      if (preset) return preset;
    }

    return {
      results: items,
      total: fused.length,
      hasMore: fused.length > items.length,
      degraded: !rearranged,
      mode: queryEmbedding ? "hybrid" : "lexical",
      answer,
    };
  };
}
