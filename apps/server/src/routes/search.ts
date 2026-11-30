import type { FastifyInstance } from "fastify";
import type { SearchResponse } from "@snaprevive/shared";
import { sessionIdFrom } from "./session";

export function registerSearchRoutes(
  app: FastifyInstance,
  deps: { search: (sessionId: string, query: string) => Promise<SearchResponse> },
): void {
  app.post("/api/search", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { query } = (request.body ?? {}) as { query?: unknown };
    if (typeof query !== "string" || !query.trim()) {
      return reply.code(400).send({ error: "查询不能为空" });
    }
    return deps.search(sessionId, query.trim());
  });
}
