import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { computePhash } from "../lib/phash";
import { findDuplicate, incrementDupCount, insertPendingShot } from "../repo/shots";
import type { PipelineJob } from "../pipeline";
import type { Queue } from "../queue";
import { sessionIdFrom } from "./session";

export function registerUploadRoutes(
  app: FastifyInstance,
  deps: { uploadDir: string; pipeline: Queue<PipelineJob> },
): void {
  app.post("/api/uploads", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });

    const ids: string[] = [];
    for await (const part of request.files()) {
      if (!part.mimetype.startsWith("image/")) {
        part.file.resume();
        continue;
      }
      const buffer = await part.toBuffer();
      if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) continue;

      const metadata = await sharp(buffer).metadata();
      const phash = await computePhash(buffer);
      const duplicate = await findDuplicate(sessionId, phash);
      if (duplicate) {
        await incrementDupCount(duplicate.id);
        ids.push(duplicate.id);
        continue;
      }

      const id = randomUUID();
      const ext = part.mimetype.split("/")[1] ?? "png";
      const storagePath = join(deps.uploadDir, `${id}.${ext}`);
      await writeFile(storagePath, buffer);
      const shot = await insertPendingShot({
        sessionId,
        filename: part.filename,
        storagePath,
        mime: part.mimetype,
        width: metadata.width ?? 0,
        height: metadata.height ?? 0,
        phash,
      });
      deps.pipeline.push({ shotId: shot.id, buffer, mime: part.mimetype });
      ids.push(shot.id);
    }

    return { ids };
  });
}
