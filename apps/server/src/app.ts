import { join } from "node:path";
import Fastify, { type FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import type { SearchResponse, Shot } from "@snaprevive/shared";
import type { PipelineJob } from "./pipeline";
import type { Queue } from "./queue";
import { registerDemoRoutes } from "./routes/demo";
import { registerFolderRoutes } from "./routes/folders";
import { registerSearchRoutes } from "./routes/search";
import { registerSeedRoutes } from "./routes/seed";
import { registerShotRoutes } from "./routes/shots";
import { registerTagRoutes } from "./routes/tags";
import { registerTimelineRoutes } from "./routes/timeline";
import { registerUploadRoutes } from "./routes/uploads";

export interface AppDeps {
  pipeline: Queue<PipelineJob>;
  search: (sessionId: string, query: string) => Promise<SearchResponse>;
  reembed?: (shot: Shot) => Promise<void>;
  resetSession: (sessionId: string) => Promise<void>;
  seed: (sessionId: string) => Promise<{ seeded: number; skipped: number }>;
  uploadDir: string;
  staticDir?: string;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.register(multipart, { limits: { fileSize: 10 * 1024 * 1024, files: 20 } });
  registerUploadRoutes(app, { uploadDir: deps.uploadDir, pipeline: deps.pipeline });
  registerShotRoutes(app, { reembed: deps.reembed, pipeline: deps.pipeline });
  registerTimelineRoutes(app);
  registerFolderRoutes(app);
  registerTagRoutes(app);
  registerSearchRoutes(app, { search: deps.search });
  registerDemoRoutes(app, { resetSession: deps.resetSession });
  registerSeedRoutes(app, { seed: deps.seed });
  app.get("/api/health", async () => ({ ok: true }));

  if (deps.staticDir) {
    app.register(fastifyStatic, { root: join(deps.staticDir), prefix: "/" });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) return reply.code(404).send({ error: "不存在" });
      return reply.sendFile("index.html");
    });
  }

  return app;
}
