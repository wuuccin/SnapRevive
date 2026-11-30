import { afterEach, describe, expect, it, vi } from "vitest";
import { embedTexts } from "./embedding";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "k", baseUrl: "https://example.test/v1" };

afterEach(() => vi.unstubAllGlobals());

describe("文本向量", () => {
  it("按顺序返回向量", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      data: [{ embedding: [0.1, 0.2] }, { embedding: [0.3, 0.4] }],
    }), { status: 200 })));

    const vectors = await embedTexts(["a", "b"], config);
    expect(vectors).toEqual([[0.1, 0.2], [0.3, 0.4]]);
  });

  it("非 200 抛出错误", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 429 })));
    await expect(embedTexts(["a"], config)).rejects.toThrow("429");
  });
});
