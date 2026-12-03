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
const foldersRepo = await import("./folders");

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
  await pool.query("TRUNCATE shots, folders CASCADE");
});

afterAll(async () => {
  await pool.query("TRUNCATE shots, folders CASCADE");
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

  it("updateShot 可更新标题、标签与文档类型", async () => {
    const shot = await repo.insertPendingShot(base);
    const updated = await repo.updateShot(shot.id, "s1", {
      title: "新标题",
      tags: ["重要", "工作"],
      docType: "网页文章",
    });
    expect(updated?.title).toBe("新标题");
    expect(updated?.tags).toEqual(["重要", "工作"]);
    expect(updated?.docType).toBe("网页文章");
    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.title).toBe("新标题");
  });

  it("updateShot 可切换收藏状态", async () => {
    const shot = await repo.insertPendingShot(base);
    expect(shot.isFavorited).toBe(false);
    const fav = await repo.updateShot(shot.id, "s1", { isFavorited: true });
    expect(fav?.isFavorited).toBe(true);
    const off = await repo.updateShot(shot.id, "s1", { isFavorited: false });
    expect(off?.isFavorited).toBe(false);
  });

  it("收藏夹 CRUD 与 session 隔离", async () => {
    expect(await foldersRepo.listFolders("s1")).toHaveLength(0);
    const f = await foldersRepo.createFolder("s1", "工作");
    expect(f.name).toBe("工作");
    expect(f.sessionId).toBe("s1");
    expect(await foldersRepo.listFolders("s1")).toHaveLength(1);
    expect(await foldersRepo.listFolders("s2")).toHaveLength(0);

    const renamed = await foldersRepo.renameFolder(f.id, "s1", "学习");
    expect(renamed?.name).toBe("学习");
    expect(await foldersRepo.renameFolder(f.id, "s2", "越权")).toBeNull();

    expect(await foldersRepo.deleteFolder(f.id, "s1")).toBe(true);
    expect(await foldersRepo.listFolders("s1")).toHaveLength(0);
    expect(await foldersRepo.deleteFolder(f.id, "s1")).toBe(false);
  });

  it("截图可移入收藏夹，删除收藏夹后截图保留且 folder_id 置空", async () => {
    const shot = await repo.insertPendingShot(base);
    const f = await foldersRepo.createFolder("s1", "待办");
    const moved = await repo.updateShot(shot.id, "s1", { folderId: f.id });
    expect(moved?.folderId).toBe(f.id);

    await foldersRepo.deleteFolder(f.id, "s1");
    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.id).toBe(shot.id); // 截图仍在
    expect(loaded?.folderId).toBeNull(); // 但已移出收藏夹
  });

  it("移入不属于本 session 的收藏夹应报错", async () => {
    const shot = await repo.insertPendingShot(base);
    const foreign = await foldersRepo.createFolder("s2", "别人的");
    await expect(repo.updateShot(shot.id, "s1", { folderId: foreign.id })).rejects.toThrow();
  });

  it("deleteShot 单张删除：dup_count=1 删记录，dup_count>1 只减计数", async () => {
    const shot = await repo.insertPendingShot(base);
    // 手动把 dup_count 改成 2 模拟重复图
    await pool.query("UPDATE shots SET dup_count = 2 WHERE id = $1", [shot.id]);
    const dec = await repo.deleteShot(shot.id, "s1");
    expect(dec).toBe(true);
    expect(await repo.getShotById(shot.id, "s1")).not.toBeNull(); // 记录还在
    const after = await pool.query("SELECT dup_count FROM shots WHERE id = $1", [shot.id]);
    expect(after.rows[0].dup_count).toBe(1);

    // 再删一次 → 真正删除
    expect(await repo.deleteShot(shot.id, "s1")).toBe(true);
    expect(await repo.getShotById(shot.id, "s1")).toBeNull();
  });

  it("deleteShot 越权删除别人的截图返回 false", async () => {
    const shot = await repo.insertPendingShot(base);
    expect(await repo.deleteShot(shot.id, "s2")).toBe(false);
    expect(await repo.getShotById(shot.id, "s1")).not.toBeNull();
  });
});
