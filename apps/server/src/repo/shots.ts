import type { Entity, Shot, ShotPatch, ShotStatus } from "@snaprevive/shared";
import { normalizeDocType } from "@snaprevive/shared";
import { unlink } from "node:fs/promises";
import { getPool } from "../db";
import { isDuplicate } from "../lib/phash";
import type { ParsedShotFields } from "../lib/modelJson";
import type { IndexedShot } from "../lib/types";
import { getFolderById } from "./folders";

export interface NewShotInput {
  sessionId: string;
  filename: string;
  storagePath: string;
  mime: string;
  width: number;
  height: number;
  phash: string;
}

interface ShotRow {
  id: string;
  session_id: string;
  filename: string;
  storage_path: string;
  mime: string;
  width: number;
  height: number;
  phash: string;
  dup_count: number;
  title: string;
  summary: string;
  doc_type: string;
  content_time: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocr_text: string;
  embedding: number[] | null;
  status: ShotStatus;
  error: string | null;
  captured_at: Date;
  is_favorited: boolean;
  folder_id: string | null;
}

function toShot(row: ShotRow): Shot {
  return {
    id: row.id,
    sessionId: row.session_id,
    filename: row.filename,
    width: row.width,
    height: row.height,
    phash: row.phash,
    dupCount: row.dup_count,
    title: row.title,
    summary: row.summary,
    docType: normalizeDocType(row.doc_type),
    contentTime: row.content_time,
    location: row.location,
    entities: Array.isArray(row.entities) ? row.entities : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    ocrText: row.ocr_text,
    status: row.status,
    error: row.error,
    capturedAt: row.captured_at.toISOString(),
    isFavorited: row.is_favorited,
    folderId: row.folder_id,
  };
}

export async function insertPendingShot(input: NewShotInput): Promise<Shot> {
  const { rows } = await getPool().query<ShotRow>(
    `INSERT INTO shots (session_id, filename, storage_path, mime, width, height, phash, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
     RETURNING *`,
    [input.sessionId, input.filename, input.storagePath, input.mime, input.width, input.height, input.phash],
  );
  return toShot(rows[0]);
}

export async function updateShotResult(
  id: string,
  fields: ParsedShotFields,
  embedding: number[],
  raw: unknown,
): Promise<void> {
  await getPool().query(
    `UPDATE shots SET
       title = $2, summary = $3, doc_type = $4, content_time = $5, location = $6,
       entities = $7, tags = $8, ocr_text = $9, embedding = $10, raw_model_output = $11,
       status = 'done', error = NULL
     WHERE id = $1`,
    [
      id,
      fields.title,
      fields.summary,
      fields.docType,
      fields.contentTime,
      fields.location,
      JSON.stringify(fields.entities),
      JSON.stringify(fields.tags),
      fields.ocrText,
      JSON.stringify(embedding),
      JSON.stringify(raw),
    ],
  );
}

export async function markShotFailed(id: string, error: string): Promise<void> {
  await getPool().query("UPDATE shots SET status = 'failed', error = $2 WHERE id = $1", [id, error.slice(0, 500)]);
}

export async function getShotById(id: string, sessionId: string): Promise<Shot | null> {
  const { rows } = await getPool().query<ShotRow>(
    "SELECT * FROM shots WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  return rows[0] ? toShot(rows[0]) : null;
}

export async function listShots(sessionId: string): Promise<Shot[]> {
  const { rows } = await getPool().query<ShotRow>(
    "SELECT * FROM shots WHERE session_id = $1 ORDER BY captured_at DESC",
    [sessionId],
  );
  return rows.map(toShot);
}

export async function findDuplicate(
  sessionId: string,
  phash: string,
): Promise<{ id: string; dupCount: number } | null> {
  const { rows } = await getPool().query<{ id: string; dup_count: number; phash: string }>(
    "SELECT id, dup_count, phash FROM shots WHERE session_id = $1",
    [sessionId],
  );
  for (const row of rows) {
    if (isDuplicate(row.phash, phash)) return { id: row.id, dupCount: row.dup_count };
  }
  return null;
}

export async function incrementDupCount(id: string): Promise<number> {
  const { rows } = await getPool().query<{ dup_count: number }>(
    "UPDATE shots SET dup_count = dup_count + 1 WHERE id = $1 RETURNING dup_count",
    [id],
  );
  return rows[0]?.dup_count ?? 1;
}

export async function loadIndexShots(sessionId: string): Promise<IndexedShot[]> {
  const { rows } = await getPool().query<ShotRow>(
    `SELECT * FROM shots
     WHERE session_id = $1 AND status = 'done' AND embedding IS NOT NULL`,
    [sessionId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary,
    docType: normalizeDocType(row.doc_type),
    contentTime: row.content_time,
    location: row.location,
    entities: Array.isArray(row.entities) ? row.entities : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    ocrText: row.ocr_text,
    embedding: Array.isArray(row.embedding) ? row.embedding : [],
    capturedAt: row.captured_at.toISOString(),
  }));
}

export async function deleteSession(sessionId: string): Promise<void> {
  await getPool().query("DELETE FROM shots WHERE session_id = $1", [sessionId]);
}

/** 删除单张：dup_count > 1 只减计数，否则删记录 + 删磁盘文件 */
export async function deleteShot(id: string, sessionId: string): Promise<boolean> {
  const { rows } = await getPool().query<{ dup_count: number; storage_path: string }>(
    "SELECT dup_count, storage_path FROM shots WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  if (rows.length === 0) return false;
  const row = rows[0];
  if (row.dup_count > 1) {
    await getPool().query("UPDATE shots SET dup_count = dup_count - 1 WHERE id = $1", [id]);
  } else {
    await getPool().query("DELETE FROM shots WHERE id = $1 AND session_id = $2", [id, sessionId]);
    try {
      await unlink(row.storage_path);
    } catch {
      // 文件可能已被清理，忽略
    }
  }
  return true;
}

/** 部分更新截图（title/tags/docType/isFavorited/folderId 任选） */
export async function updateShot(
  id: string,
  sessionId: string,
  patch: ShotPatch,
): Promise<Shot | null> {
  // 越权校验：folderId 非空时必须属于当前 session
  if (patch.folderId != null) {
    const folder = await getFolderById(patch.folderId, sessionId);
    if (!folder) throw new Error("收藏夹不存在");
  }
  const sets: string[] = [];
  const vals: unknown[] = [];
  let i = 1;
  if (patch.title !== undefined) {
    sets.push(`title = $${i++}`);
    vals.push(patch.title);
  }
  if (patch.tags !== undefined) {
    sets.push(`tags = $${i++}`);
    vals.push(JSON.stringify(patch.tags));
  }
  if (patch.docType !== undefined) {
    sets.push(`doc_type = $${i++}`);
    vals.push(patch.docType);
  }
  if (patch.isFavorited !== undefined) {
    sets.push(`is_favorited = $${i++}`);
    vals.push(patch.isFavorited);
  }
  if (patch.folderId !== undefined) {
    sets.push(`folder_id = $${i++}`);
    vals.push(patch.folderId);
  }
  if (sets.length === 0) return getShotById(id, sessionId);
  vals.push(id, sessionId);
  const { rows } = await getPool().query<ShotRow>(
    `UPDATE shots SET ${sets.join(", ")} WHERE id = $${i++} AND session_id = $${i++} RETURNING *`,
    vals,
  );
  return rows[0] ? toShot(rows[0]) : null;
}

export async function getShotImage(
  id: string,
  sessionId: string,
): Promise<{ path: string; mime: string } | null> {
  const { rows } = await getPool().query<{ storage_path: string; mime: string }>(
    "SELECT storage_path, mime FROM shots WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  return rows[0] ? { path: rows[0].storage_path, mime: rows[0].mime } : null;
}
