import { afterEach, describe, expect, it, vi } from "vitest";
import { rerank } from "./rerank";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "k", baseUrl: "https://example.test/v1" };

const candidates = [
  { id: "a", title: "课程通知", summary: "周三交材料", docType: "聊天记录" as const, contentTime: null, entities: [], tags: ["课程"], ocrText: "下周三前交材料" },
  { id: "b", title: "快递单", summary: "顺丰", docType: "订单支付" as const, contentTime: null, entities: [], tags: ["快递"], ocrText: "顺丰单号 SF1234567890" },
];

afterEach(() => vi.unstubAllGlobals());

describe("大模型重排", () => {
  it("返回合法的重排结果", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"results":[{"id":"a","score":0.9,"reason":"提到交材料"}]}' } }],
    }), { status: 200 })));

    const result = await rerank("交材料", candidates, config);
    expect(result).toEqual({
      items: [{ id: "a", score: 0.9, reason: "提到交材料" }],
      answer: null,
    });
  });

  it("同一次调用返回答案", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"results":[{"id":"a","score":0.9,"reason":"提到交材料"}],"answer":"11 月 18 日前提交"}' } }],
    }), { status: 200 })));

    const result = await rerank("什么时候交材料", candidates, config);
    expect(result?.answer).toBe("11 月 18 日前提交");
  });

  it("答案为空字符串时归一为 null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"results":[{"id":"a","score":0.9,"reason":"提到"}],"answer":"   "}' } }],
    }), { status: 200 })));

    const result = await rerank("交材料", candidates, config);
    expect(result?.answer).toBeNull();
  });

  it("请求失败返回 null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 500 })));
    expect(await rerank("交材料", candidates, config)).toBeNull();
  });

  it("非法 JSON 返回 null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: "我无法回答" } }],
    }), { status: 200 })));
    expect(await rerank("交材料", candidates, config)).toBeNull();
  });
});
