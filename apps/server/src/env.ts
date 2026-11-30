import "dotenv/config";
import { paths } from "./paths";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`缺少环境变量 ${name}`);
  return value;
}

export const env = {
  databaseUrl: required("DATABASE_URL"),
  dashscopeApiKey: required("DASHSCOPE_API_KEY"),
  dashscopeBaseUrl: process.env.DASHSCOPE_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
  visionModel: process.env.VISION_MODEL ?? "qwen-vl-max",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "text-embedding-v3",
  rerankModel: process.env.RERANK_MODEL ?? "qwen-plus",
  port: Number(process.env.PORT ?? 3000),
  serveStatic: process.env.SERVE_STATIC === "1",
  uploadDir: process.env.UPLOAD_DIR ?? paths.uploadDir,
  seedDir: paths.seedDir,
  staticDir: paths.webDist,
};
