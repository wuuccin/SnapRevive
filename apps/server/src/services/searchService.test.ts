import { describe, expect, it, vi } from "vitest";
import { createSearchService } from "./searchService";
import type { IndexedShot } from "../lib/types";

const shot: IndexedShot = {
  id: "a", title: "下周三前交材料", summary: "班级群", docType: "聊天记录",
  contentTime: "2026-10-15", location: null, entities: [], tags: ["课程"],
  ocrText: "周三前交材料", embedding: [1, 0], capturedAt: "2026-10-15T00:00:00.000Z",
};

describe("检索服务", () => {
  it("没有数据时返回空结果", async () => {
    const search = createSearchService({
      loadShots: async () => [],
      embed: async () => [[1, 0]],
      rerank: async () => [],
    });
    const res = await search("s1", "交材料");
    expect(res.results).toEqual([]);
  });

  it("重排成功时采用模型顺序与解释", async () => {
    const search = createSearchService({
      loadShots: async () => [shot],
      embed: async () => [[1, 0]],
      rerank: async () => [{ id: "a", score: 0.92, reason: "提到下周三交材料" }],
    });
    const res = await search("s1", "周三交材料");
    expect(res.degraded).toBe(false);
    expect(res.mode).toBe("hybrid");
    expect(res.results[0].reason).toBe("提到下周三交材料");
  });

  it("向量与重排都失败时走预置结果", async () => {
    const preset = { results: [{ id: "a", score: 1, reason: "预置", highlights: [] }], degraded: true, mode: "preset" as const };
    const search = createSearchService({
      loadShots: async () => [shot],
      embed: async () => { throw new Error("down"); },
      rerank: async () => null,
      preset: (query) => (query === "周三交材料" ? preset : null),
    });
    const res = await search("s1", "周三交材料");
    expect(res.mode).toBe("preset");
  });
});
