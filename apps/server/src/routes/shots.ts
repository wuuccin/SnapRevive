import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { DOC_TYPES, type DocType, type Shot } from "@snaprevive/shared";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import type { PipelineJob } from "../pipeline";
import type { Queue } from "../queue";
import {
  countShots,
  deleteShot,
  getShotById,
  getShotFile,
  getShotImage,
  listShotsPage,
  markShotPending,
  updateShot,
} from "../repo/shots";
import { sessionIdFrom } from "./session";

export function registerShotRoutes(
  app: FastifyInstance,
  deps: {
    reembed?: (shot: Shot) => Promise<void>;
    pipeline: Queue<PipelineJob>;
  },
): void {
  app.get("/api/shots", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const query = (request.query ?? {}) as { limit?: string; cursor?: string };
    const [page, counts] = await Promise.all([
      listShotsPage(sessionId, { limit: Number(query.limit), cursor: query.cursor ?? null }),
      countShots(sessionId),
    ]);
    return { shots: page.shots, nextCursor: page.nextCursor, counts };
  });

  app.get("/api/shots/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const shot = await getShotById(id, sessionId);
    return shot ?? reply.code(404).send({ error: "不存在" });
  });

  app.get("/api/shots/:id/thumb", async (request, reply) => {
    const sessionId = sessionIdFrom(request, { allowQuery: true });
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const image = await getShotImage(id, sessionId);
    if (!image) return reply.code(404).send({ error: "不存在" });
    try {
      const buffer = await sharp(image.path)
        .resize({ width: 480, withoutEnlargement: true })
        .webp({ quality: 70 })
        .toBuffer();
      reply.header("Cache-Control", "private, max-age=604800, immutable");
      reply.header("X-Content-Type-Options", "nosniff");
      reply.type("image/webp");
      return reply.send(buffer);
    } catch {
      return reply.code(500).send({ error: "缩略图生成失败" });
    }
  });

  app.get("/api/shots/:id/image", async (request, reply) => {
    const sessionId = sessionIdFrom(request, { allowQuery: true });
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const image = await getShotImage(id, sessionId);
    if (!image) return reply.code(404).send({ error: "不存在" });
    reply.header("Cache-Control", "private, max-age=86400");
    reply.header("X-Content-Type-Options", "nosniff");
    reply.type(image.mime);
    return reply.send(createReadStream(image.path));
  });

  app.post("/api/shots/:id/retry", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const record = await getShotFile(id, sessionId);
    if (!record) return reply.code(404).send({ error: "不存在" });
    if (record.status !== "failed") {
      return reply.code(400).send({ error: "只有识别失败的截图可以重试" });
    }
    const buffer = await readFile(record.storagePath).catch(() => null);
    if (!buffer) return reply.code(400).send({ error: "原文件不存在，请重新上传" });

    await markShotPending(id, sessionId);
    deps.pipeline.push({ shotId: id, buffer, mime: record.mime });
    return { ok: true };
  });

  app.delete("/api/shots/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const ok = await deleteShot(id, sessionId);
    if (!ok) return reply.code(404).send({ error: "不存在" });
    return { ok: true };
  });

  app.patch("/api/shots/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as Partial<{
      title: string;
      tags: string[];
      docType: DocType;
      isFavorited: boolean;
      folderId: string | null;
      todoStatus: "open" | "done" | null;
    }>;
    if (body.title !== undefined && (typeof body.title !== "string" || body.title.length > 100)) {
      return reply.code(400).send({ error: "标题不能超过 100 个字符" });
    }
    if (
      body.tags !== undefined &&
      (!Array.isArray(body.tags) ||
        body.tags.length > 20 ||
        body.tags.some((tag) => typeof tag !== "string" || !tag.trim() || tag.trim().length > 20))
    ) {
      return reply.code(400).send({ error: "标签需为 1–20 个，每个不超过 20 字" });
    }
    if (body.docType !== undefined && !DOC_TYPES.includes(body.docType)) {
      return reply.code(400).send({ error: "文档类型不合法" });
    }
    if (body.isFavorited !== undefined && typeof body.isFavorited !== "boolean") {
      return reply.code(400).send({ error: "收藏状态不合法" });
    }
    if (
      body.folderId !== undefined &&
      body.folderId !== null &&
      typeof body.folderId !== "string"
    ) {
      return reply.code(400).send({ error: "收藏夹不合法" });
    }
    if (
      body.todoStatus !== undefined &&
      body.todoStatus !== null &&
      body.todoStatus !== "open" &&
      body.todoStatus !== "done"
    ) {
      return reply.code(400).send({ error: "待办状态不合法" });
    }
    try {
      const shot = await updateShot(id, sessionId, {
        title: body.title?.trim(),
        tags: body.tags ? [...new Set(body.tags.map((tag) => tag.trim()))] : undefined,
        docType: body.docType,
        isFavorited: body.isFavorited,
        folderId: body.folderId,
        todoStatus: body.todoStatus,
      });
      if (!shot) return reply.code(404).send({ error: "不存在" });
      const contentChanged =
        body.title !== undefined || body.tags !== undefined || body.docType !== undefined;
      if (deps.reembed && contentChanged) {
        void deps.reembed(shot).catch(() => undefined);
      }
      return { shot };
    } catch (e) {
      return reply.code(400).send({ error: (e as Error).message });
    }
  });
}
