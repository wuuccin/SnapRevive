import type { SearchHit, SearchResponse } from "@snaprevive/shared";
import { fuse, highlightTerms } from "../lib/search";
import type { IndexedShot } from "../lib/types";

export interface SearchDeps {
  loadShots: (sessionId: string) => Promise<IndexedShot[]>;
  embed: (texts: string[]) => Promise<number[][]>;
  rerank: (
    query: string,
    candidates: Array<Pick<IndexedShot, "id" | "title" | "summary" | "docType" | "contentTime" | "entities" | "tags">>,
  ) => Promise<Array<{ id: string; score: number; reason: string }> | null>;
  preset?: (query: string) => SearchResponse | null;
}

function pickHighlights(terms: string[], shot: IndexedShot): string[] {
  const corpus = `${shot.title}\n${shot.summary}\n${shot.ocrText}`;
  return terms.filter((term) => corpus.includes(term)).slice(0, 3);
}

export function createSearchService(deps: SearchDeps) {
  return async function search(sessionId: string, query: string): Promise<SearchResponse> {
    const shots = await deps.loadShots(sessionId);
    if (shots.length === 0) return { results: [], degraded: false, mode: "hybrid" };

    let queryEmbedding: number[] | null = null;
    try {
      queryEmbedding = (await deps.embed([query]))[0] ?? null;
    } catch {
      queryEmbedding = null;
    }

    const fused = fuse(query, queryEmbedding, shots);
    const terms = highlightTerms(query, fused.slice(0, 20).map((r) => r.shot));

    let items: SearchHit[] = fused.slice(0, 5).map(({ shot, score }) => ({
      id: shot.id,
      score,
      reason: "",
      highlights: pickHighlights(terms, shot),
    }));

    const rearranged = await deps.rerank(
      query,
      fused.slice(0, 20).map(({ shot: s }) => ({
        id: s.id, title: s.title, summary: s.summary, docType: s.docType,
        contentTime: s.contentTime, entities: s.entities, tags: s.tags,
      })),
    );

    if (rearranged) {
      const byId = new Map(items.map((item) => [item.id, item]));
      const ordered: SearchHit[] = [];
      for (const item of rearranged) {
        const base = byId.get(item.id);
        if (!base) continue;
        ordered.push({ ...base, score: item.score, reason: item.reason });
        byId.delete(item.id);
      }
      for (const leftover of byId.values()) ordered.push(leftover);
      items = ordered.slice(0, 5);
    } else if (!queryEmbedding && deps.preset) {
      const preset = deps.preset(query);
      if (preset) return preset;
    }

    return {
      results: items,
      degraded: !rearranged,
      mode: queryEmbedding ? "hybrid" : "lexical",
    };
  };
}
