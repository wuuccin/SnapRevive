import type { FastifyInstance } from "fastify";
import {
  createFolder,
  deleteFolder,
  folderNameExists,
  listFolders,
  renameFolder,
} from "../repo/folders";
import { sessionIdFrom } from "./session";

function folderName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length > 0 && name.length <= 40 ? name : null;
}

export function registerFolderRoutes(app: FastifyInstance): void {
  app.get("/api/folders", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    return { folders: await listFolders(sessionId) };
  });

  app.post("/api/folders", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const body = (request.body ?? {}) as { name?: string };
    const name = folderName(body.name);
    if (!name) return reply.code(400).send({ error: "收藏夹名称需为 1–40 个字符" });
    if (await folderNameExists(sessionId, name)) {
      return reply.code(409).send({ error: "已存在同名收藏夹" });
    }
    const folder = await createFolder(sessionId, name);
    return reply.code(201).send({ folder });
  });

  app.patch("/api/folders/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { name?: string };
    const name = folderName(body.name);
    if (!name) return reply.code(400).send({ error: "收藏夹名称需为 1–40 个字符" });
    if (await folderNameExists(sessionId, name, id)) {
      return reply.code(409).send({ error: "已存在同名收藏夹" });
    }
    const folder = await renameFolder(id, sessionId, name);
    if (!folder) return reply.code(404).send({ error: "不存在" });
    return { folder };
  });

  app.delete("/api/folders/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const ok = await deleteFolder(id, sessionId);
    if (!ok) return reply.code(404).send({ error: "不存在" });
    return { ok: true };
  });
}
