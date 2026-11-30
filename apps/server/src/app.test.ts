import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "./app";

async function makeApp() {
  const uploadDir = await mkdtemp(join(tmpdir(), "snaprevive-"));
  return buildApp({
    pipeline: { push: vi.fn(), size: () => 0 },
    search: async () => ({ results: [], degraded: false, mode: "hybrid" }),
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
    expect(res.json()).toEqual({ results: [], degraded: false, mode: "hybrid" });
    await app.close();
  });

  it("重置调用注入的 resetSession", async () => {
    const resetSession = vi.fn(async () => undefined);
    const app = buildApp({
      pipeline: { push: vi.fn(), size: () => 0 },
      search: async () => ({ results: [], degraded: false, mode: "hybrid" }),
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
