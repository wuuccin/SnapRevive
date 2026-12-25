import { fetchWithRetry } from "./http";
import { modelConfig, type ModelConfig } from "./modelConfig";

export async function embedTexts(texts: string[], config: ModelConfig = modelConfig()): Promise<number[][]> {
  const response = await fetchWithRetry(
    `${config.baseUrl}/embeddings`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.EMBEDDING_MODEL ?? "text-embedding-v3",
        input: texts,
      }),
    },
    { timeoutMs: 20000, retries: 2 },
  );

  if (!response.ok) {
    throw new Error(`向量接口请求失败: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: Array<{ embedding?: number[] }> };
  if (!Array.isArray(payload.data)) throw new Error("向量接口返回格式异常");

  return payload.data.map((item) => {
    if (!Array.isArray(item.embedding)) throw new Error("向量接口缺少 embedding");
    return item.embedding;
  });
}
