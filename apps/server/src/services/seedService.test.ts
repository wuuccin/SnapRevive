import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createSeedService } from "./seedService";

describe("预置数据灌入", () => {
  it("空目录返回 0/0", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seed-"));
    await mkdir(join(dir, "images"));
    await mkdir(join(dir, "results"));

    const service = createSeedService({
      seedDir: dir,
      uploadDir: dir,
      insertPending: vi.fn(),
      updateResult: vi.fn(),
    });
    expect(await service("s1")).toEqual({ seeded: 0, skipped: 0 });
  });

  it("有图片但没有结果文件时跳过", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seed-"));
    await mkdir(join(dir, "images"));
    await mkdir(join(dir, "results"));
    await writeFile(join(dir, "images", "a.png"), Buffer.from("x"));

    const service = createSeedService({
      seedDir: dir,
      uploadDir: dir,
      insertPending: vi.fn(),
      updateResult: vi.fn(),
    });
    expect(await service("s1")).toEqual({ seeded: 0, skipped: 1 });
  });
});
