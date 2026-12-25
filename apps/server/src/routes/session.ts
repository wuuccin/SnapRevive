import type { FastifyRequest } from "fastify";

export function sessionIdFrom(
  request: FastifyRequest,
  options: { allowQuery?: boolean } = {},
): string | null {
  const header = request.headers["x-session-id"];
  if (typeof header === "string" && header.trim()) return header.trim();
  // 默认只认请求头，避免 API 通过 URL 里的 ?session= 被直接调用；图片地址例外
  if (!options.allowQuery) return null;
  const query = (request.query as { session?: string } | undefined)?.session;
  return typeof query === "string" && query.trim() ? query.trim() : null;
}
