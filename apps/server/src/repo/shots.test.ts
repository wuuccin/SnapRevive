import "dotenv/config";
import { readFileSync } from "node:fs";
import { mkdtemp, stat, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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
const tripsRepo = await import("./trips");
const tagsRepo = await import("./tags");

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
  await pool.query("TRUNCATE shots, folders, tags CASCADE");
});

afterAll(async () => {
  await pool.query("TRUNCATE shots, folders, tags CASCADE");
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

  it("失败记录不参与判重，可重新上传识别", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.markShotFailed(shot.id, "模型超时");
    expect(await repo.findDuplicate("s1", "00000000000000fe")).toBeNull();
  });

  it("不同 session 的数据彼此隔离", async () => {
    await repo.insertPendingShot(base);
    expect(await repo.listShots("s2")).toHaveLength(0);
    expect(await repo.listShots("s1")).toHaveLength(1);
  });

  it("loadIndexShots 只返回已完成的记录，向量缺失时降级为空数组", async () => {
    const pending = await repo.insertPendingShot(base);
    const done = await repo.insertPendingShot({ ...base, filename: "b.png", phash: "1111111111111111" });
    await repo.updateShotResult(done.id, {
      title: "快递", summary: "", docType: "订单支付", contentTime: null,
      location: null, entities: [], tags: [], ocrText: "顺丰",
    }, [1, 0, 0], {});
    const doneNoVector = await repo.insertPendingShot({ ...base, filename: "c.png", phash: "2222222222222222" });
    await repo.updateShotResult(doneNoVector.id, {
      title: "无向量", summary: "", docType: "其他", contentTime: null,
      location: null, entities: [], tags: [], ocrText: "",
    }, null, {});

    const index = await repo.loadIndexShots("s1");
    expect(index).toHaveLength(2);
    expect(index.some((s) => s.id === pending.id)).toBe(false);
    expect(index.find((s) => s.id === done.id)?.embedding).toEqual([1, 0, 0]);
    expect(index.find((s) => s.id === doneNoVector.id)?.embedding).toEqual([]);
  });

  it("删除 session 会清空截图与收藏夹", async () => {
    await repo.insertPendingShot(base);
    await foldersRepo.createFolder("s1", "行程");
    await repo.deleteSession("s1");
    expect(await repo.listShots("s1")).toHaveLength(0);
    expect(await foldersRepo.listFolders("s1")).toHaveLength(0);
  });

  it("删除 session 只清理上传目录内的文件", async () => {
    const uploadDir = await mkdtemp(join(tmpdir(), "snap-upload-"));
    const inside = join(uploadDir, "inside.png");
    const outside = join(tmpdir(), `snap-outside-${Date.now()}.png`);
    await writeFile(inside, "x");
    await writeFile(outside, "x");
    await repo.insertPendingShot({ ...base, storagePath: inside });
    await repo.insertPendingShot({
      ...base,
      filename: "b.png",
      phash: "1111111111111111",
      storagePath: outside,
    });

    await repo.deleteSession("s1", uploadDir);

    await expect(stat(inside)).rejects.toThrow();
    expect((await stat(outside)).size).toBe(1);
    await unlink(outside);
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

  it("编辑标题后清空旧向量，等待重建", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.updateShotResult(shot.id, {
      title: "旧标题", summary: "", docType: "其他", contentTime: null,
      location: null, entities: [], tags: [], ocrText: "",
    }, [1, 0], {});
    await repo.updateShot(shot.id, "s1", { title: "新标题" });

    const index = await repo.loadIndexShots("s1");
    expect(index.find((item) => item.id === shot.id)?.embedding).toEqual([]);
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

  it("游标分页按时间倒序且不重不漏", async () => {
    for (let i = 1; i <= 5; i++) {
      await pool.query(
        `INSERT INTO shots (session_id, filename, storage_path, mime, width, height, phash, title, captured_at)
         VALUES ('s1', $1, $2, 'image/png', 10, 10, $3, $4, $5)`,
        [
          `f${i}.png`,
          `/tmp/f${i}.png`,
          String(i).padStart(16, "0"),
          `图${i}`,
          `2026-11-0${i}T00:00:00Z`,
        ],
      );
    }
    const p1 = await repo.listShotsPage("s1", { limit: 2 });
    expect(p1.shots.map((s) => s.title)).toEqual(["图5", "图4"]);
    const p2 = await repo.listShotsPage("s1", { limit: 2, cursor: p1.nextCursor });
    expect(p2.shots.map((s) => s.title)).toEqual(["图3", "图2"]);
    const p3 = await repo.listShotsPage("s1", { limit: 2, cursor: p2.nextCursor });
    expect(p3.shots.map((s) => s.title)).toEqual(["图1"]);
    expect(p3.nextCursor).toBeNull();
    // 跨 session 不可见
    expect(await repo.listShotsPage("s2", { limit: 2 })).toEqual({ shots: [], nextCursor: null });
  });

  it("countShots 汇总收藏、状态、分类与标签", async () => {
    const fav = await repo.insertPendingShot({ ...base, filename: "fav.png", phash: "0000000000000001" });
    await repo.updateShot(fav.id, "s1", { isFavorited: true });
    const failed = await repo.insertPendingShot({
      ...base,
      filename: "failed.png",
      phash: "0000000000000002",
    });
    await repo.markShotFailed(failed.id, "模型超时");
    const done = await repo.insertPendingShot({ ...base, filename: "done.png", phash: "0000000000000003" });
    await repo.updateShotResult(
      done.id,
      {
        title: "发票",
        summary: "",
        docType: "凭证票据",
        contentTime: null,
        location: null,
        entities: [],
        tags: ["报销"],
        ocrText: "",
      },
      null,
      {},
    );
    const folder = await foldersRepo.createFolder("s1", "工作");
    await repo.updateShot(done.id, "s1", { folderId: folder.id });
    await repo.insertPendingShot({ ...base, sessionId: "s2", phash: "0000000000000004" });

    const counts = await repo.countShots("s1");
    expect(counts).toMatchObject({
      total: 3,
      favorites: 1,
      unfiled: 2,
      pending: 1,
      failed: 1,
      done: 1,
      todo: 2,
      byFolder: { [folder.id]: 1 },
      byDocType: { 其他: 2, 凭证票据: 1 },
      byTag: { 报销: 1 },
    });
  });

  it("待办状态可加入、完成与清空，并计入统计", async () => {
    const shot = await repo.insertPendingShot(base);
    const open = await repo.updateShot(shot.id, "s1", { todoStatus: "open" });
    expect(open?.todoStatus).toBe("open");
    expect((await repo.countShots("s1")).openTodos).toBe(1);

    const done = await repo.updateShot(shot.id, "s1", { todoStatus: "done" });
    expect(done?.todoStatus).toBe("done");
    expect((await repo.countShots("s1")).openTodos).toBe(0);

    const cleared = await repo.updateShot(shot.id, "s1", { todoStatus: null });
    expect(cleared?.todoStatus).toBeNull();
  });

  it("标签库支持新建、重命名同步到截图、删除", async () => {
    const shot = await repo.insertPendingShot({ ...base, phash: "0000000000000005" });
    await repo.updateShotResult(
      shot.id,
      {
        title: "发票",
        summary: "",
        docType: "凭证票据",
        contentTime: null,
        location: null,
        entities: [],
        tags: ["报销", "工作"],
        ocrText: "",
      },
      null,
      {},
    );

    expect(await tagsRepo.createTag("s1", "旅行")).toBe(true);
    expect(await tagsRepo.createTag("s1", "旅行")).toBe(false);
    expect(await tagsRepo.listSessionTags("s1")).toEqual(["旅行"]);

    expect(await tagsRepo.renameTag("s1", "报销", "发票")).toBe("renamed");
    const renamed = await repo.getShotById(shot.id, "s1");
    expect(renamed?.tags.slice().sort()).toEqual(["工作", "发票"].sort());
    expect((await repo.countShots("s1")).customTags).toContain("发票");

    // 目标标签已被其它截图使用视为冲突
    expect(await tagsRepo.renameTag("s1", "发票", "工作")).toBe("conflict");
    expect(await tagsRepo.renameTag("s1", "不存在", "新标签")).toBe("missing");

    expect(await tagsRepo.deleteTag("s1", "发票")).toBe(true);
    expect((await repo.getShotById(shot.id, "s1"))?.tags).toEqual(["工作"]);
    expect(await tagsRepo.deleteTag("s1", "发票")).toBe(false);
  });

  it("行程覆盖可改名、移出，并在删除会话时清理", async () => {
    await tripsRepo.upsertTripOverride("s1", "杭州|2026-11-10", { name: "杭州看展" });
    const merged = await tripsRepo.upsertTripOverride("s1", "杭州|2026-11-10", {
      excludedIds: ["a"],
    });
    expect(merged.name).toBe("杭州看展");
    expect(merged.excludedIds).toEqual(["a"]);

    const overrides = await tripsRepo.getTripOverrides("s1");
    expect(overrides["杭州|2026-11-10"]?.name).toBe("杭州看展");

    await repo.deleteSession("s1");
    expect(await tripsRepo.getTripOverrides("s1")).toEqual({});
  });
});
