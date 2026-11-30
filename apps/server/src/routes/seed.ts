import type { FastifyInstance } from "fastify";
import { sessionIdFrom } from "./session";

export function registerSeedRoutes(
  app: FastifyInstance,
  deps: { seed: (sessionId: string) => Promise<{ seeded: number; skipped: number }> },
): void {
  app.post("/api/demo/seed", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    return deps.seed(sessionId);
  });
}
