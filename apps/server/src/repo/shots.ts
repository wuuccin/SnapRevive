import type { Entity, Shot, ShotCounts, ShotPatch, ShotStatus } from "@snaprevive/shared";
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
  todo_status: "open" | "done" | null;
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
    todoStatus: row.todo_status ?? null,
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
  embedding: number[] | null,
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
      embedding ? JSON.stringify(embedding) : null,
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

export interface ShotPage {
  shots: Shot[];
  nextCursor: string | null;
}

const MAX_PAGE_SIZE = 200;

function parseCursor(cursor?: string | null): { at: string; id: string } | null {
  if (!cursor) return null;
  const sep = cursor.lastIndexOf("|");
  if (sep <= 0) return null;
  const at = cursor.slice(0, sep);
  const id = cursor.slice(sep + 1);
  if (!at || !id || Number.isNaN(Date.parse(at))) return null;
  return { at, id };
}

/** 按 captured_at DESC, id DESC 的稳定游标分页 */
export async function listShotsPage(
  sessionId: string,
  options: { limit?: number; cursor?: string | null } = {},
): Promise<ShotPage> {
  const limit = Math.min(Math.max(Math.floor(options.limit ?? 60) || 60, 1), MAX_PAGE_SIZE);
  const cursor = parseCursor(options.cursor);
  const { rows } = cursor
    ? await getPool().query<ShotRow>(
        `SELECT * FROM shots
         WHERE session_id = $1 AND (captured_at < $2 OR (captured_at = $2 AND id < $3))
         ORDER BY captured_at DESC, id DESC
         LIMIT $4`,
        [sessionId, cursor.at, cursor.id, limit],
      )
    : await getPool().query<ShotRow>(
        `SELECT * FROM shots WHERE session_id = $1
         ORDER BY captured_at DESC, id DESC
         LIMIT $2`,
        [sessionId, limit],
      );
  const shots = rows.map(toShot);
  const last = shots[shots.length - 1];
  const nextCursor =
    shots.length === limit && last ? `${last.capturedAt}|${last.id}` : null;
  return { shots, nextCursor };
}

/** 会话级统计：总数 / 收藏 / 未归档 / 各收藏夹 / 各分类 / 标签 / 状态 */
export async function countShots(sessionId: string): Promise<ShotCounts> {
  const pool = getPool();
  const [base, byFolder, byDocType, byTag, customTags] = await Promise.all([
    pool.query<{
      total: string;
      favorites: string;
      unfiled: string;
      pending: string;
      failed: string;
      done: string;
      open_todos: string;
    }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE is_favorited)::text AS favorites,
         COUNT(*) FILTER (WHERE folder_id IS NULL)::text AS unfiled,
         COUNT(*) FILTER (WHERE status IN ('pending', 'processing'))::text AS pending,
         COUNT(*) FILTER (WHERE status = 'failed')::text AS failed,
         COUNT(*) FILTER (WHERE status = 'done')::text AS done,
         COUNT(*) FILTER (WHERE todo_status = 'open')::text AS open_todos
       FROM shots WHERE session_id = $1`,
      [sessionId],
    ),
    pool.query<{ folder_id: string; count: string }>(
      `SELECT folder_id, COUNT(*)::text AS count FROM shots
       WHERE session_id = $1 AND folder_id IS NOT NULL
       GROUP BY folder_id`,
      [sessionId],
    ),
    pool.query<{ doc_type: string; count: string }>(
      `SELECT doc_type, COUNT(*)::text AS count FROM shots
       WHERE session_id = $1 GROUP BY doc_type`,
      [sessionId],
    ),
    pool.query<{ tag: string; count: string }>(
      `SELECT tag, COUNT(*)::text AS count FROM shots, jsonb_array_elements_text(tags) AS tag
       WHERE session_id = $1 AND tag <> ''
       GROUP BY tag ORDER BY COUNT(*) DESC LIMIT 32`,
      [sessionId],
    ),
    pool.query<{ name: string }>(
      "SELECT name FROM tags WHERE session_id = $1 ORDER BY created_at, name",
      [sessionId],
    ),
  ]);
  const row = base.rows[0];
  const num = (value: string | undefined) => Number(value ?? 0);
  const toRecord = <T extends Record<string, unknown>>(rows: T[], key: keyof T) => {
    const out: Record<string, number> = {};
    for (const item of rows) out[String(item[key])] = num(String(item.count ?? 0));
    return out;
  };
  const pending = num(row?.pending);
  const failed = num(row?.failed);
  return {
    total: num(row?.total),
    favorites: num(row?.favorites),
    unfiled: num(row?.unfiled),
    byFolder: toRecord(byFolder.rows, "folder_id"),
    byDocType: toRecord(byDocType.rows, "doc_type"),
    byTag: toRecord(byTag.rows, "tag"),
    customTags: customTags.rows.map((row) => row.name),
    pending,
    failed,
    done: num(row?.done),
    todo: pending + failed,
    openTodos: num(row?.open_todos),
  };
}

export async function findDuplicate(
  sessionId: string,
  phash: string,
): Promise<{ id: string; dupCount: number } | null> {
  const { rows } = await getPool().query<{ id: string; dup_count: number; phash: string }>(
    "SELECT id, dup_count, phash FROM shots WHERE session_id = $1 AND status <> 'failed'",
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
     WHERE session_id = $1 AND status = 'done'`,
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

export async function deleteSession(sessionId: string, uploadDir?: string): Promise<void> {
  const pool = getPool();
  const { rows } = await pool.query<{ storage_path: string }>(
    "SELECT storage_path FROM shots WHERE session_id = $1",
    [sessionId],
  );
  await pool.query("DELETE FROM shots WHERE session_id = $1", [sessionId]);
  await pool.query("DELETE FROM folders WHERE session_id = $1", [sessionId]);
  await pool.query("DELETE FROM tags WHERE session_id = $1", [sessionId]);
  await pool.query("DELETE FROM trip_overrides WHERE session_id = $1", [sessionId]);
  // 只清理上传目录内的文件，避免误删 seed 源素材等外部资源
  await Promise.all(
    rows
      .filter((row) => !uploadDir || row.storage_path.startsWith(uploadDir))
      .map((row) => unlink(row.storage_path).catch(() => undefined)),
  );
}

/** 编辑标题/标签/分类后重建向量 */
export async function updateShotEmbedding(id: string, embedding: number[]): Promise<void> {
  await getPool().query("UPDATE shots SET embedding = $2 WHERE id = $1", [
    id,
    JSON.stringify(embedding),
  ]);
}

/** 服务启动时把上次进程遗留的 pending/processing 标记为失败，避免前端无限轮询 */
export async function failInterruptedShots(): Promise<number> {
  const { rowCount } = await getPool().query(
    `UPDATE shots SET status = 'failed', error = $1 WHERE status IN ('pending', 'processing')`,
    ["服务重启，解析中断"],
  );
  return rowCount ?? 0;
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
  let contentChanged = false;
  if (patch.title !== undefined) {
    sets.push(`title = $${i++}`);
    vals.push(patch.title);
    contentChanged = true;
  }
  if (patch.tags !== undefined) {
    sets.push(`tags = $${i++}`);
    vals.push(JSON.stringify(patch.tags));
    contentChanged = true;
  }
  if (patch.docType !== undefined) {
    sets.push(`doc_type = $${i++}`);
    vals.push(patch.docType);
    contentChanged = true;
  }
  // 内容变了就作废旧向量，等待异步重建，避免语义搜索继续命中旧内容
  if (contentChanged) sets.push("embedding = NULL");
  if (patch.isFavorited !== undefined) {
    sets.push(`is_favorited = $${i++}`);
    vals.push(patch.isFavorited);
  }
  if (patch.folderId !== undefined) {
    sets.push(`folder_id = $${i++}`);
    vals.push(patch.folderId);
  }
  if (patch.todoStatus !== undefined) {
    sets.push(`todo_status = $${i++}`);
    vals.push(patch.todoStatus);
  }
  if (sets.length === 0) return getShotById(id, sessionId);
  vals.push(id, sessionId);
  const { rows } = await getPool().query<ShotRow>(
    `UPDATE shots SET ${sets.join(", ")} WHERE id = $${i++} AND session_id = $${i++} RETURNING *`,
    vals,
  );
  return rows[0] ? toShot(rows[0]) : null;
}

export interface ShotFileRecord {
  id: string;
  storagePath: string;
  mime: string;
  filename: string;
  status: string;
}

export async function getShotFile(id: string, sessionId: string): Promise<ShotFileRecord | null> {
  const { rows } = await getPool().query<{
    id: string;
    storage_path: string;
    mime: string;
    filename: string;
    status: string;
  }>(
    "SELECT id, storage_path, mime, filename, status FROM shots WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  const row = rows[0];
  return row
    ? {
        id: row.id,
        storagePath: row.storage_path,
        mime: row.mime,
        filename: row.filename,
        status: row.status,
      }
    : null;
}

/** 重新排队识别：清空旧结果与向量，状态回到 pending */
export async function markShotPending(id: string, sessionId: string): Promise<void> {
  await getPool().query(
    `UPDATE shots SET status = 'pending', error = NULL, embedding = NULL
     WHERE id = $1 AND session_id = $2`,
    [id, sessionId],
  );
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
