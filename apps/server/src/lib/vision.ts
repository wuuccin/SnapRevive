import { fetchWithRetry } from "./http";
import { parseShotFields, type ParsedShotFields } from "./modelJson";
import { modelConfig, type ModelConfig } from "./modelConfig";

export const VISION_PROMPT = [
  "你是截图信息提取器。请阅读这张截图，只输出一个 JSON 对象，不要输出解释，不要使用 Markdown。",
  "字段要求：",
  "- title：不超过 20 字的标题",
  "- summary：2-3 句中文摘要",
  "- doc_type：必须是以下之一：聊天记录、通知公告、网页文章、海报活动、订单支付、凭证票据、证件信息、其他",
  "- content_time：截图内容中提到的时间，格式 YYYY-MM-DD；只有相对时间时按今天换算；无法确定填 null",
  "- location：地点，优先返回城市名（如「杭州」），没有填 null",
  '- entities：数组，元素为 {"type":"person|org|amount|phone|order_no|url|date","value":"..."}',
  "- tags：3-8 个中文标签",
  "- ocr_text：截图中的完整文字，保持原顺序",
].join("\n");

export interface VisionResult {
  fields: ParsedShotFields;
  raw: unknown;
}

export function buildVisionBody(imageBase64: string, mime: string): unknown {
  return {
    model: process.env.VISION_MODEL ?? "qwen-vl-max",
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${mime};base64,${imageBase64}` } },
          { type: "text", text: VISION_PROMPT },
        ],
      },
    ],
  };
}

export function extractMessageContent(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: { content?: unknown } }).message;
  return typeof message?.content === "string" ? message.content : null;
}

export async function analyzeImage(
  imageBase64: string,
  mime: string,
  config: ModelConfig = modelConfig(),
): Promise<VisionResult> {
  const response = await fetchWithRetry(
    `${config.baseUrl}/chat/completions`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(buildVisionBody(imageBase64, mime)),
    },
    { timeoutMs: 30000, retries: 1 },
  );

  if (!response.ok) {
    throw new Error(`视觉模型请求失败: ${response.status}`);
  }

  const payload = await response.json();
  const content = extractMessageContent(payload);
  if (!content) throw new Error("视觉模型返回内容为空");

  const parsed = parseShotFields(content);
  if (!parsed.ok) throw new Error(parsed.error);

  return { fields: parsed.value, raw: payload };
}
