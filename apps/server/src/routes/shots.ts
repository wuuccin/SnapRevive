import { createReadStream } from "node:fs";
import type { FastifyInstance } from "fastify";
import { getShotById, getShotImage, listShots } from "../repo/shots";
import { sessionIdFrom } from "./session";

export function registerShotRoutes(app: FastifyInstance): void {
  app.get("/api/shots", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    return { shots: await listShots(sessionId) };
  });

  app.get("/api/shots/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const shot = await getShotById(id, sessionId);
    return shot ?? reply.code(404).send({ error: "不存在" });
  });

  app.get("/api/shots/:id/image", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const image = await getShotImage(id, sessionId);
    if (!image) return reply.code(404).send({ error: "不存在" });
    reply.type(image.mime);
    return reply.send(createReadStream(image.path));
  });
}
