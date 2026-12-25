import type { Folder } from "@snaprevive/shared";
import { getPool } from "../db";

interface FolderRow {
  id: string;
  session_id: string;
  name: string;
  created_at: Date;
}

function toFolder(row: FolderRow): Folder {
  return {
    id: row.id,
    sessionId: row.session_id,
    name: row.name,
    createdAt: row.created_at.toISOString(),
  };
}

export async function listFolders(sessionId: string): Promise<Folder[]> {
  const { rows } = await getPool().query<FolderRow>(
    "SELECT * FROM folders WHERE session_id = $1 ORDER BY created_at",
    [sessionId],
  );
  return rows.map(toFolder);
}

export async function getFolderById(id: string, sessionId: string): Promise<Folder | null> {
  const { rows } = await getPool().query<FolderRow>(
    "SELECT * FROM folders WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  return rows[0] ? toFolder(rows[0]) : null;
}

export async function folderNameExists(
  sessionId: string,
  name: string,
  excludeId?: string,
): Promise<boolean> {
  const { rows } = await getPool().query(
    `SELECT 1 FROM folders WHERE session_id = $1 AND name = $2 ${
      excludeId ? "AND id <> $3" : ""
    } LIMIT 1`,
    excludeId ? [sessionId, name, excludeId] : [sessionId, name],
  );
  return rows.length > 0;
}

export async function createFolder(sessionId: string, name: string): Promise<Folder> {
  const { rows } = await getPool().query<FolderRow>(
    "INSERT INTO folders (session_id, name) VALUES ($1, $2) RETURNING *",
    [sessionId, name.trim() || "未命名收藏夹"],
  );
  return toFolder(rows[0]);
}

export async function renameFolder(id: string, sessionId: string, name: string): Promise<Folder | null> {
  const { rows } = await getPool().query<FolderRow>(
    "UPDATE folders SET name = $3 WHERE id = $1 AND session_id = $2 RETURNING *",
    [id, sessionId, name.trim() || "未命名收藏夹"],
  );
  return rows[0] ? toFolder(rows[0]) : null;
}

/** 删除收藏夹：外键 ON DELETE SET NULL 会自动把其内截图 folder_id 置空，不删截图 */
export async function deleteFolder(id: string, sessionId: string): Promise<boolean> {
  const { rowCount } = await getPool().query(
    "DELETE FROM folders WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );
  return (rowCount ?? 0) > 0;
}
