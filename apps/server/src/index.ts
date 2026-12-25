import { mkdir } from "node:fs/promises";
import type { Shot } from "@snaprevive/shared";
import { buildApp } from "./app";
import { env } from "./env";
import { embedTexts } from "./lib/embedding";
import { rerank } from "./lib/rerank";
import { analyzeImage } from "./lib/vision";
import { buildShotText, createPipeline } from "./pipeline";
import * as repo from "./repo/shots";
import { createSearchService } from "./services/searchService";
import { createSeedService } from "./services/seedService";

await mkdir(env.uploadDir, { recursive: true });

// 上次进程遗留的解析任务已丢失，启动时标记失败，避免前端无限轮询
const recovered = await repo.failInterruptedShots();
if (recovered > 0) console.log(`已将 ${recovered} 张中断的截图标记为失败`);

const pipeline = createPipeline(
  {
    analyze: (buffer, mime) => analyzeImage(buffer.toString("base64"), mime),
    embed: embedTexts,
    repo,
  },
  3,
);

const search = createSearchService({
  loadShots: repo.loadIndexShots,
  embed: embedTexts,
  rerank,
});

const seed = createSeedService({
  seedDir: env.seedDir,
  uploadDir: env.uploadDir,
  insertPending: repo.insertPendingShot,
  updateResult: repo.updateShotResult,
});

const resetSession = (sessionId: string) => repo.deleteSession(sessionId, env.uploadDir);

const reembed = async (shot: Shot) => {
  const [embedding] = await embedTexts([buildShotText(shot)]);
  if (embedding) await repo.updateShotEmbedding(shot.id, embedding);
};

const app = buildApp({
  pipeline,
  search,
  reembed,
  resetSession,
  seed,
  uploadDir: env.uploadDir,
  staticDir: env.serveStatic ? env.staticDir : undefined,
});

await app.listen({ port: env.port, host: "0.0.0.0" });
console.log(`SnapRevive server listening on http://localhost:${env.port}`);
