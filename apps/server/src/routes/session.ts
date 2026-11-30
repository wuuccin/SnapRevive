import type { FastifyRequest } from "fastify";

export function sessionIdFrom(request: FastifyRequest): string | null {
  const header = request.headers["x-session-id"];
  if (typeof header === "string" && header.trim()) return header.trim();
  const query = (request.query as { session?: string } | undefined)?.session;
  return typeof query === "string" && query.trim() ? query.trim() : null;
}
