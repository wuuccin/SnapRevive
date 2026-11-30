import "dotenv/config";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!process.env.DATABASE_URL) throw new Error("缺少 TEST_DATABASE_URL");

const here = dirname(fileURLToPath(import.meta.url));
const schema = readFileSync(join(here, "../schema.sql"), "utf8");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const repo = await import("./shots");

const base = {
  sessionId: "s1",
  filename: "a.png",
  storagePath: "/tmp/a.png",
  mime: "image/png",
  width: 100,
  height: 80,
  phash: "00000000000000ff",
};

beforeAll(async () => {
  await pool.query(schema);
});

beforeEach(async () => {
  await pool.query("TRUNCATE shots");
});

afterAll(async () => {
  await pool.query("TRUNCATE shots");
  await pool.end();
});

describe("截图数据访问", () => {
  it("插入待处理截图", async () => {
    const shot = await repo.insertPendingShot(base);
    expect(shot.id).toMatch(/[0-9a-f-]{36}/);
    expect(shot.status).toBe("pending");
    expect(shot.docType).toBe("其他");
    expect(shot.tags).toEqual([]);
  });

  it("写入识别结果后状态为 done", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.updateShotResult(
      shot.id,
      {
        title: "交材料",
        summary: "周三前提交",
        docType: "聊天记录",
        contentTime: "2026-11-18",
        location: null,
        entities: [{ type: "person", value: "学习委员" }],
        tags: ["课程"],
        ocrText: "周三前交材料",
      },
      [0.1, 0.2],
      { ok: true },
    );

    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.status).toBe("done");
    expect(loaded?.title).toBe("交材料");
    expect(loaded?.contentTime).toBe("2026-11-18");
    expect(loaded?.tags).toEqual(["课程"]);
  });

  it("失败标记写入错误信息", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.markShotFailed(shot.id, "模型超时");
    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.status).toBe("failed");
    expect(loaded?.error).toBe("模型超时");
  });

  it("同一 session 内按汉明距离判重", async () => {
    const shot = await repo.insertPendingShot(base);
    const dup = await repo.findDuplicate("s1", "00000000000000fe");
    expect(dup?.id).toBe(shot.id);
    expect(await repo.findDuplicate("s2", "00000000000000fe")).toBeNull();
  });

  it("不同 session 的数据彼此隔离", async () => {
    await repo.insertPendingShot(base);
    expect(await repo.listShots("s2")).toHaveLength(0);
    expect(await repo.listShots("s1")).toHaveLength(1);
  });

  it("loadIndexShots 只返回已完成且有向量的记录", async () => {
    const pending = await repo.insertPendingShot(base);
    const done = await repo.insertPendingShot({ ...base, filename: "b.png", phash: "1111111111111111" });
    await repo.updateShotResult(done.id, {
      title: "快递", summary: "", docType: "订单支付", contentTime: null,
      location: null, entities: [], tags: [], ocrText: "顺丰",
    }, [1, 0, 0], {});

    const index = await repo.loadIndexShots("s1");
    expect(index).toHaveLength(1);
    expect(index[0].id).toBe(done.id);
    expect(index.some((s) => s.id === pending.id)).toBe(false);
  });

  it("删除 session 会清空该 session 的全部数据", async () => {
    await repo.insertPendingShot(base);
    await repo.deleteSession("s1");
    expect(await repo.listShots("s1")).toHaveLength(0);
  });
});
