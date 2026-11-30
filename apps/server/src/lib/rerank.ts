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
}

export interface RerankItem {
  id: string;
  score: number;
  reason: string;
}

export async function rerank(
  query: string,
  candidates: RerankCandidate[],
  config: ModelConfig = modelConfig(),
): Promise<RerankItem[] | null> {
  if (candidates.length === 0) return [];

  const prompt = [
    "你是截图检索重排器。根据用户查询，从候选截图中选出最相关的 1-5 张。",
    '只输出 JSON：{"results":[{"id":"候选id","score":0到1,"reason":"一句中文解释"}]}',
    `用户查询：${query}`,
    `候选：${JSON.stringify(candidates)}`,
  ].join("\n");

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.RERANK_MODEL ?? "qwen-plus",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) return null;

    const payload = await response.json();
    const content = (payload as { choices?: Array<{ message?: { content?: string } }> }).choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;

    const json = extractJsonBlock(content) as { results?: unknown } | null;
    if (!json || !Array.isArray(json.results)) return null;

    const validIds = new Set(candidates.map((c) => c.id));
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

    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}
