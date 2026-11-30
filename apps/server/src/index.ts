import { mkdir } from "node:fs/promises";
import { buildApp } from "./app";
import { env } from "./env";
import { embedTexts } from "./lib/embedding";
import { rerank } from "./lib/rerank";
import { analyzeImage } from "./lib/vision";
import { createPipeline } from "./pipeline";
import * as repo from "./repo/shots";
import { createSearchService } from "./services/searchService";
import { createSeedService } from "./services/seedService";

await mkdir(env.uploadDir, { recursive: true });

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
  insertPending: repo.insertPendingShot,
  updateResult: repo.updateShotResult,
});

const app = buildApp({
  pipeline,
  search,
  resetSession: repo.deleteSession,
  seed,
  uploadDir: env.uploadDir,
  staticDir: env.serveStatic ? env.staticDir : undefined,
});

await app.listen({ port: env.port, host: "0.0.0.0" });
console.log(`SnapRevive server listening on http://localhost:${env.port}`);
