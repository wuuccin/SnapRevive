import { normalizeDocType, type DocType, type Entity } from "@snaprevive/shared";

export interface ParsedShotFields {
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
}

export function extractJsonBlock(raw: string): unknown | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [fenced?.[1], raw];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start === -1 || end <= start) continue;
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      // 继续尝试下一个候选
    }
  }
  return null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === value ? value : null;
}

function normalizeEntities(value: unknown): Entity[] {
  if (!Array.isArray(value)) return [];
  const result: Entity[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const type = asString((item as Record<string, unknown>).type);
    const val = asString((item as Record<string, unknown>).value);
    if (!type || !val) continue;
    const entity: Entity = { type, value: val };
    const bbox = (item as Record<string, unknown>).bbox;
    if (Array.isArray(bbox) && bbox.length === 4 && bbox.every((n) => typeof n === "number")) {
      entity.bbox = bbox as [number, number, number, number];
    }
    result.push(entity);
  }
  return result;
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((t): t is string => typeof t === "string" && t.trim().length > 0).map((t) => t.trim());
}

export function parseShotFields(raw: string): { ok: true; value: ParsedShotFields } | { ok: false; error: string } {
  const json = extractJsonBlock(raw);
  if (!json || typeof json !== "object") {
    return { ok: false, error: "无法从模型输出中解析 JSON" };
  }
  const obj = json as Record<string, unknown>;
  return {
    ok: true,
    value: {
      title: asString(obj.title, "未命名截图").slice(0, 40) || "未命名截图",
      summary: asString(obj.summary),
      docType: normalizeDocType(obj.doc_type),
      contentTime: normalizeDate(obj.content_time),
      location: asString(obj.location) || null,
      entities: normalizeEntities(obj.entities),
      tags: normalizeTags(obj.tags).slice(0, 8),
      ocrText: asString(obj.ocr_text),
    },
  };
}
