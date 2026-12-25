import { describe, expect, it } from "vitest";
import { createPipeline, shotText } from "./pipeline";
import type { ParsedShotFields } from "./lib/modelJson";

const fields: ParsedShotFields = {
  title: "交材料",
  summary: "周三前提交",
  docType: "聊天记录",
  contentTime: "2026-11-18",
  location: null,
  entities: [{ type: "person", value: "学习委员" }],
  tags: ["课程"],
  ocrText: "周三前交材料",
};

async function waitFor(check: () => boolean, timeout = 1000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeout) throw new Error("等待超时");
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe("识别流水线", () => {
  it("成功时写入识别结果", async () => {
    const updated: Array<{ id: string; title: string }> = [];
    const pipeline = createPipeline({
      analyze: async () => ({ fields, raw: {} }),
      embed: async () => [[0.1, 0.2]],
      repo: {
        updateShotResult: async (id, result) => { updated.push({ id, title: result.title }); },
        markShotFailed: async () => undefined,
      },
    }, 2);

    pipeline.push({ shotId: "shot-1", buffer: Buffer.from("x"), mime: "image/png" });
    await waitFor(() => updated.length === 1);
    expect(updated[0]).toEqual({ id: "shot-1", title: "交材料" });
  });

  it("向量化失败时仍保存识别结果", async () => {
    const saved: Array<{ id: string; embedding: number[] | null }> = [];
    const failed: string[] = [];
    const pipeline = createPipeline({
      analyze: async () => ({ fields, raw: {} }),
      embed: async () => { throw new Error("向量接口挂了"); },
      repo: {
        updateShotResult: async (id, _result, embedding) => { saved.push({ id, embedding }); },
        markShotFailed: async (id) => { failed.push(id); },
      },
    }, 1);

    pipeline.push({ shotId: "shot-3", buffer: Buffer.from("x"), mime: "image/png" });
    await waitFor(() => saved.length === 1);
    expect(saved[0]).toEqual({ id: "shot-3", embedding: null });
    expect(failed).toHaveLength(0);
  });

  it("失败时标记错误且不抛出", async () => {
    const failed: Array<{ id: string; error: string }> = [];
    const pipeline = createPipeline({
      analyze: async () => { throw new Error("模型超时"); },
      embed: async () => [[0]],
      repo: {
        updateShotResult: async () => undefined,
        markShotFailed: async (id, error) => { failed.push({ id, error }); },
      },
    }, 1);

    pipeline.push({ shotId: "shot-2", buffer: Buffer.from("x"), mime: "image/png" });
    await waitFor(() => failed.length === 1);
    expect(failed[0].id).toBe("shot-2");
    expect(failed[0].error).toBe("模型超时");
  });

  it("待向量化的文本包含关键字段", () => {
    const text = shotText(fields);
    expect(text).toContain("交材料");
    expect(text).toContain("学习委员");
    expect(text).toContain("课程");
  });
});
