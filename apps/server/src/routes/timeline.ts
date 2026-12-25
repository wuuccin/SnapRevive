import type { FastifyInstance } from "fastify";
import { buildDue, buildOpenTodos, buildTrips, formatLocalDate } from "../lib/timeline";
import { listShots } from "../repo/shots";
import { getTripOverrides, upsertTripOverride } from "../repo/trips";
import { sessionIdFrom } from "./session";

export function registerTimelineRoutes(app: FastifyInstance): void {
  app.get("/api/timeline", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const [shots, overrides] = await Promise.all([
      listShots(sessionId),
      getTripOverrides(sessionId),
    ]);
    return {
      due: buildDue(shots, { today: formatLocalDate() }),
      trips: buildTrips(shots, overrides),
      todos: buildOpenTodos(shots),
    };
  });

  app.patch("/api/trips", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const body = (request.body ?? {}) as {
      key?: unknown;
      name?: unknown;
      excludedShotIds?: unknown;
      excludeShotId?: unknown;
    };
    const key = typeof body.key === "string" ? body.key.trim() : "";
    if (!key || key.length > 160) {
      return reply.code(400).send({ error: "行程标识不合法" });
    }
    if (
      body.name !== undefined &&
      (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 40)
    ) {
      return reply.code(400).send({ error: "行程名称需为 1–40 个字符" });
    }
    if (
      body.excludedShotIds !== undefined &&
      (!Array.isArray(body.excludedShotIds) ||
        body.excludedShotIds.length > 500 ||
        body.excludedShotIds.some((id) => typeof id !== "string"))
    ) {
      return reply.code(400).send({ error: "移出的截图列表不合法" });
    }
    if (body.excludeShotId !== undefined && typeof body.excludeShotId !== "string") {
      return reply.code(400).send({ error: "移出的截图不合法" });
    }

    let excludedIds: string[] | undefined;
    if (Array.isArray(body.excludedShotIds)) {
      excludedIds = [...new Set(body.excludedShotIds as string[])];
    } else if (typeof body.excludeShotId === "string") {
      const existing = (await getTripOverrides(sessionId))[key]?.excludedIds ?? [];
      excludedIds = [...new Set([...existing, body.excludeShotId])];
    }

    const override = await upsertTripOverride(sessionId, key, {
      name: typeof body.name === "string" ? body.name : undefined,
      excludedIds,
    });
    return { override };
  });
}
