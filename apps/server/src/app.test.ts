import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Shot } from "@snaprevive/shared";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "./app";
import { insertPendingShot } from "./repo/shots";

vi.mock("./repo/shots", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./repo/shots")>();
  return { ...actual, findDuplicate: vi.fn(async () => null), insertPendingShot: vi.fn() };
});

async function makeApp() {
  const uploadDir = await mkdtemp(join(tmpdir(), "snaprevive-"));
  return buildApp({
    pipeline: { push: vi.fn(), size: () => 0 },
    search: async () => ({ results: [], total: 0, hasMore: false, degraded: false, mode: "hybrid", answer: null }),
    resetSession: vi.fn(async () => undefined),
    seed: async () => ({ seeded: 0, skipped: 0 }),
    uploadDir,
  });
}

describe("HTTP 接口", () => {
  it("健康检查", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    await app.close();
  });

  it("缺少 session 时拒绝上传", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/uploads" });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it("上传后返回并处理数据库生成的截图 ID", async () => {
    vi.mocked(insertPendingShot).mockResolvedValue({ id: "database-shot-id" } as Shot);
    const push = vi.fn();
    const app = buildApp({
      pipeline: { push, size: () => 0 },
      search: async () => ({ results: [], total: 0, hasMore: false, degraded: false, mode: "hybrid", answer: null }),
      resetSession: vi.fn(async () => undefined),
      seed: async () => ({ seeded: 0, skipped: 0 }),
      uploadDir: await mkdtemp(join(tmpdir(), "snaprevive-")),
    });
    const png = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 255, g: 255, b: 255 } },
    }).png().toBuffer();
    const boundary = "----snaprevive-test";
    const payload = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="a.png"\r\nContent-Type: image/png\r\n\r\n`),
      png,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const res = await app.inject({
      method: "POST",
      url: "/api/uploads",
      headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "x-session-id": "s1" },
      payload,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ids: ["database-shot-id"], failed: [] });
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ shotId: "database-shot-id" }));
    await app.close();
  });

  it("搜索空查询返回 400", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST", url: "/api/search",
      headers: { "x-session-id": "s1" },
      payload: { query: "  " },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it("正常搜索透传 session 与查询", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST", url: "/api/search",
      headers: { "x-session-id": "s1" },
      payload: { query: "交材料" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      results: [],
      total: 0,
      hasMore: false,
      degraded: false,
      mode: "hybrid",
      answer: null,
    });
    await app.close();
  });

  it("重置调用注入的 resetSession", async () => {
    const resetSession = vi.fn(async () => undefined);
    const app = buildApp({
      pipeline: { push: vi.fn(), size: () => 0 },
      search: async () => ({ results: [], total: 0, hasMore: false, degraded: false, mode: "hybrid", answer: null }),
      resetSession,
      seed: async () => ({ seeded: 0, skipped: 0 }),
      uploadDir: await mkdtemp(join(tmpdir(), "snaprevive-")),
    });
    const res = await app.inject({
      method: "POST", url: "/api/demo/reset",
      headers: { "x-session-id": "s1" },
    });
    expect(res.statusCode).toBe(200);
    expect(resetSession).toHaveBeenCalledWith("s1");
    await app.close();
  });
});
