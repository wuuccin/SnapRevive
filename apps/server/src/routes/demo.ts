import type { FastifyInstance } from "fastify";
import { sessionIdFrom } from "./session";

export function registerDemoRoutes(
  app: FastifyInstance,
  deps: { resetSession: (sessionId: string) => Promise<void> },
): void {
  app.post("/api/demo/reset", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    await deps.resetSession(sessionId);
    return { ok: true };
  });
}
