import sharp from "sharp";
import type { ParsedShotFields } from "./lib/modelJson";
import { createQueue, type Queue } from "./queue";

export interface PipelineJob {
  shotId: string;
  buffer: Buffer;
  mime: string;
}

export interface PipelineDeps {
  analyze: (buffer: Buffer, mime: string) => Promise<{ fields: ParsedShotFields; raw: unknown }>;
  embed: (texts: string[]) => Promise<number[][]>;
  repo: {
    updateShotResult: (
      id: string,
      fields: ParsedShotFields,
      embedding: number[] | null,
      raw: unknown,
    ) => Promise<void>;
    markShotFailed: (id: string, error: string) => Promise<void>;
  };
}

export interface SearchTextFields {
  title: string;
  summary: string;
  ocrText: string;
  tags: string[];
  entities: Array<{ type: string; value: string }>;
  location: string | null;
}

/** 生成用于向量化的统一文本，识别流水线与编辑后重建索引共用 */
export function buildShotText(fields: SearchTextFields): string {
  return [
    fields.title,
    fields.summary,
    fields.ocrText,
    fields.tags.join(" "),
    fields.entities.map((e) => `${e.type}:${e.value}`).join(" "),
    fields.location ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function shotText(fields: ParsedShotFields): string {
  return buildShotText(fields);
}

export function createPipeline(deps: PipelineDeps, concurrency = 3): Queue<PipelineJob> {
  return createQueue(async (job) => {
    let vision: { fields: ParsedShotFields; raw: unknown };
    try {
      const prepared = await prepareImage(job.buffer, job.mime);
      vision = await deps.analyze(prepared.buffer, prepared.mime);
    } catch (error) {
      await deps.repo.markShotFailed(job.shotId, errorMessage(error));
      return;
    }

    // 向量化失败不应丢掉已经拿到的识别结果，先降级为“可展示、仅词法可搜”
    let embedding: number[] | null = null;
    try {
      const [vector] = await deps.embed([shotText(vision.fields)]);
      embedding = vector ?? null;
    } catch {
      embedding = null;
    }

    try {
      await deps.repo.updateShotResult(job.shotId, vision.fields, embedding, vision.raw);
    } catch (error) {
      await deps.repo.markShotFailed(job.shotId, errorMessage(error));
    }
  }, concurrency);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 送模型前压缩到最长边 1600，避免大图超限或拖慢识别 */
async function prepareImage(
  buffer: Buffer,
  mime: string,
): Promise<{ buffer: Buffer; mime: string }> {
  try {
    const compressed = await sharp(buffer)
      .rotate()
      .flatten({ background: "#ffffff" })
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    return { buffer: compressed, mime: "image/jpeg" };
  } catch {
    return { buffer, mime };
  }
}
