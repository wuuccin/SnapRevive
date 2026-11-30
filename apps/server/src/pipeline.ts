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
    updateShotResult: (id: string, fields: ParsedShotFields, embedding: number[], raw: unknown) => Promise<void>;
    markShotFailed: (id: string, error: string) => Promise<void>;
  };
}

export function shotText(fields: ParsedShotFields): string {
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

export function createPipeline(deps: PipelineDeps, concurrency = 3): Queue<PipelineJob> {
  return createQueue(async (job) => {
    try {
      const vision = await deps.analyze(job.buffer, job.mime);
      const [embedding] = await deps.embed([shotText(vision.fields)]);
      await deps.repo.updateShotResult(job.shotId, vision.fields, embedding, vision.raw);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await deps.repo.markShotFailed(job.shotId, message);
    }
  }, concurrency);
}
