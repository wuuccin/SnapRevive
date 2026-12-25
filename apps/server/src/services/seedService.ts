import { randomUUID } from "node:crypto";
import { copyFile, readdir, readFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { computePhash } from "../lib/phash";
import type { ParsedShotFields } from "../lib/modelJson";

export interface SeedResult {
  fields: ParsedShotFields;
  embedding: number[];
  raw: unknown;
}

export interface SeedDeps {
  seedDir: string;
  uploadDir: string;
  insertPending: (input: {
    sessionId: string; filename: string; storagePath: string; mime: string;
    width: number; height: number; phash: string;
  }) => Promise<{ id: string }>;
  updateResult: (id: string, fields: ParsedShotFields, embedding: number[], raw: unknown) => Promise<void>;
}

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export function createSeedService(deps: SeedDeps) {
  return async function seed(sessionId: string): Promise<{ seeded: number; skipped: number }> {
    const imagesDir = join(deps.seedDir, "images");
    const resultsDir = join(deps.seedDir, "results");

    let files: string[] = [];
    try {
      files = await readdir(imagesDir);
    } catch {
      return { seeded: 0, skipped: 0 };
    }

    let seeded = 0;
    let skipped = 0;

    for (const file of files) {
      if (!IMAGE_EXT.has(extname(file).toLowerCase())) continue;
      const key = basename(file, extname(file));
      let result: SeedResult;
      try {
        result = JSON.parse(await readFile(join(resultsDir, `${key}.json`), "utf8")) as SeedResult;
      } catch {
        skipped++;
        continue;
      }

      const sourcePath = join(imagesDir, file);
      const ext = extname(file).toLowerCase();
      const buffer = await readFile(sourcePath);
      const metadata = await sharp(buffer).metadata();
      const phash = await computePhash(buffer);

      // 复制到上传目录，避免重置/删除时误删 seed 源素材
      const storagePath = join(deps.uploadDir, `${randomUUID()}${ext}`);
      await copyFile(sourcePath, storagePath);

      const shot = await deps.insertPending({
        sessionId,
        filename: file,
        storagePath,
        mime: ext === ".png" ? "image/png" : "image/jpeg",
        width: metadata.width ?? 0,
        height: metadata.height ?? 0,
        phash,
      });
      await deps.updateResult(shot.id, result.fields, result.embedding, result.raw);
      seeded++;
    }

    return { seeded, skipped };
  };
}
