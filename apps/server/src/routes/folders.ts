import type { FastifyInstance } from "fastify";
import { createFolder, deleteFolder, listFolders, renameFolder } from "../repo/folders";
import { sessionIdFrom } from "./session";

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
    const folder = await createFolder(sessionId, body.name ?? "未命名收藏夹");
    return reply.code(201).send({ folder });
  });

  app.patch("/api/folders/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { name?: string };
    const folder = await renameFolder(id, sessionId, body.name ?? "");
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
