import type { FastifyInstance } from "fastify";
import { createTag, deleteTag, renameTag } from "../repo/tags";
import { sessionIdFrom } from "./session";

function tagName(value: unknown, maxLength = 20): string | null {
  if (typeof value !== "string") return null;
  // 允许用户输入 #报销，统一去掉开头的井号
  const name = value.trim().replace(/^#+/, "").trim();
  return name.length > 0 && name.length <= maxLength ? name : null;
}

export function registerTagRoutes(app: FastifyInstance): void {
  app.post("/api/tags", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const name = tagName((request.body as { name?: unknown } | null)?.name);
    if (!name) return reply.code(400).send({ error: "标签名需为 1–20 个字符" });
    const created = await createTag(sessionId, name);
    if (!created) return reply.code(409).send({ error: "已存在同名标签" });
    return reply.code(201).send({ ok: true });
  });

  app.patch("/api/tags/:name", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { name } = request.params as { name: string };
    // 旧标签可能是模型生成的较长标签，放宽上限以便仍能改名/删除
    const from = tagName(name, 60);
    const to = tagName((request.body as { name?: unknown } | null)?.name);
    if (!from || !to) return reply.code(400).send({ error: "标签名需为 1–20 个字符" });

    const result = await renameTag(sessionId, from, to);
    if (result === "missing") return reply.code(404).send({ error: "标签不存在" });
    if (result === "conflict") return reply.code(409).send({ error: "已存在同名标签" });
    return { ok: true };
  });

  app.delete("/api/tags/:name", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { name } = request.params as { name: string };
    const tag = tagName(name, 60);
    if (!tag) return reply.code(400).send({ error: "标签名不合法" });
    const ok = await deleteTag(sessionId, tag);
    if (!ok) return reply.code(404).send({ error: "标签不存在" });
    return { ok: true };
  });
}
