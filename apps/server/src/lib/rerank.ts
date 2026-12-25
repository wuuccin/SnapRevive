import type { DocType, Entity } from "@snaprevive/shared";
import { extractJsonBlock } from "./modelJson";
import { modelConfig, type ModelConfig } from "./modelConfig";

export interface RerankCandidate {
  id: string;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
}

export interface RerankItem {
  id: string;
  score: number;
  reason: string;
}

/** 一次调用同时得到排序结果与可展示的一句话答案 */
export interface RerankOutcome {
  items: RerankItem[];
  answer: string | null;
}

const ANSWER_MAX_LENGTH = 200;
const OCR_MAX_LENGTH = 400;

function buildPrompt(query: string, candidates: RerankCandidate[]): string {
  const brief = candidates.map((candidate) => ({
    id: candidate.id,
    title: candidate.title,
    summary: candidate.summary,
    docType: candidate.docType,
    contentTime: candidate.contentTime,
    entities: candidate.entities,
    tags: candidate.tags,
    ocrText: candidate.ocrText.slice(0, OCR_MAX_LENGTH),
  }));

  return [
    "你是截图检索与问答器，需要一次完成两件事：",
    "1. 从候选截图中选出最相关的 1-5 张，按相关度从高到低排序。",
    "2. 用一句话直接回答用户的问题，答案必须能在候选中找到依据。",
    '只输出 JSON：{"results":[{"id":"候选id","score":0到1,"reason":"一句中文解释"}],"answer":"直接答案或 null"}',
    "如果候选中没有能直接回答问题的信息，answer 必须填 null，不要编造。",
    `用户查询：${query}`,
    `候选：${JSON.stringify(brief)}`,
  ].join("\n");
}

function normalizeAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;
  return trimmed.slice(0, ANSWER_MAX_LENGTH);
}

export async function rerank(
  query: string,
  candidates: RerankCandidate[],
  config: ModelConfig = modelConfig(),
): Promise<RerankOutcome | null> {
  if (candidates.length === 0) return { items: [], answer: null };

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.RERANK_MODEL ?? "qwen-plus",
        messages: [{ role: "user", content: buildPrompt(query, candidates) }],
      }),
    });

    if (!response.ok) return null;

    const payload = await response.json();
    const content = (payload as { choices?: Array<{ message?: { content?: string } }> }).choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;

    const json = extractJsonBlock(content) as { results?: unknown; answer?: unknown } | null;
    if (!json || !Array.isArray(json.results)) return null;

    const validIds = new Set(candidates.map((candidate) => candidate.id));
    const items: RerankItem[] = [];
    for (const item of json.results) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      const id = typeof record.id === "string" ? record.id : "";
      const score = typeof record.score === "number" ? record.score : 0;
      const reason = typeof record.reason === "string" ? record.reason : "";
      if (!validIds.has(id)) continue;
      items.push({ id, score, reason });
    }

    if (items.length === 0) return null;
    return { items, answer: normalizeAnswer(json.answer) };
  } catch {
    return null;
  }
}
