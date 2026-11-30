import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeImage, buildVisionBody, extractMessageContent, VISION_PROMPT } from "./vision";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "test-key", baseUrl: "https://example.test/v1" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("视觉模型请求", () => {
  it("请求体包含图片 data URI 与提示词", () => {
    const body = buildVisionBody("abc123", "image/png") as any;
    expect(body.messages[0].content[0].image_url.url).toBe("data:image/png;base64,abc123");
    expect(body.messages[0].content[1].text).toBe(VISION_PROMPT);
  });

  it("能从响应中取出 content", () => {
    expect(extractMessageContent({ choices: [{ message: { content: "hello" } }] })).toBe("hello");
    expect(extractMessageContent({ choices: [] })).toBeNull();
    expect(extractMessageContent(null)).toBeNull();
  });

  it("解析模型返回为结构化字段", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"title":"交材料","doc_type":"聊天记录"}' } }],
    }), { status: 200, headers: { "content-type": "application/json" } })));

    const result = await analyzeImage("abc", "image/png", config);
    expect(result.fields.title).toBe("交材料");
    expect(result.fields.docType).toBe("聊天记录");
    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toBe("https://example.test/v1/chat/completions");
    expect((init as RequestInit).headers).toMatchObject({ authorization: "Bearer test-key" });
  });

  it("非 200 响应抛出错误", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 500 })));
    await expect(analyzeImage("abc", "image/png", config)).rejects.toThrow("500");
  });
});
