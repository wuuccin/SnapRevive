import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { computePhash } from "../lib/phash";
import { findDuplicate, incrementDupCount, insertPendingShot } from "../repo/shots";
import type { PipelineJob } from "../pipeline";
import type { Queue } from "../queue";
import { sessionIdFrom } from "./session";

const MAX_BYTES = 10 * 1024 * 1024;

/** 只接受可被 sharp 稳定解码的位图格式，避免 SVG 等带来脚本执行风险 */
const FORMAT_INFO: Record<string, { ext: string; mime: string }> = {
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  png: { ext: "png", mime: "image/png" },
  webp: { ext: "webp", mime: "image/webp" },
  gif: { ext: "gif", mime: "image/gif" },
  avif: { ext: "avif", mime: "image/avif" },
};

const ALLOWED_MIME = new Set(Object.values(FORMAT_INFO).map((item) => item.mime));

export function registerUploadRoutes(
  app: FastifyInstance,
  deps: { uploadDir: string; pipeline: Queue<PipelineJob> },
): void {
  app.post("/api/uploads", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });

    const ids: string[] = [];
    const failed: Array<{ filename: string; error: string }> = [];

    for await (const part of request.files()) {
      if (!ALLOWED_MIME.has(part.mimetype)) {
        part.file.resume();
        failed.push({ filename: part.filename, error: "不支持的图片格式" });
        continue;
      }

      let storagePath: string | null = null;
      try {
        const buffer = await part.toBuffer();
        if (buffer.length === 0) throw new Error("文件为空");
        if (buffer.length > MAX_BYTES) throw new Error("文件超过 10MB");

        const metadata = await sharp(buffer).metadata();
        const format = metadata.format ? FORMAT_INFO[metadata.format] : undefined;
        if (!format) throw new Error("不支持的图片格式");

        const phash = await computePhash(buffer);
        const duplicate = await findDuplicate(sessionId, phash);
        if (duplicate) {
          await incrementDupCount(duplicate.id);
          ids.push(duplicate.id);
          continue;
        }

        const id = randomUUID();
        storagePath = join(deps.uploadDir, `${id}.${format.ext}`);
        await writeFile(storagePath, buffer);
        const shot = await insertPendingShot({
          sessionId,
          filename: part.filename,
          storagePath,
          mime: format.mime,
          width: metadata.width ?? 0,
          height: metadata.height ?? 0,
          phash,
        });
        deps.pipeline.push({ shotId: shot.id, buffer, mime: format.mime });
        ids.push(shot.id);
        storagePath = null; // 已入库，后续异常不再删除文件
      } catch (error) {
        if (storagePath) await unlink(storagePath).catch(() => undefined);
        failed.push({
          filename: part.filename,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return { ids, failed };
  });
}
