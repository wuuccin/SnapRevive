import { getPool } from "../db";

export type RenameTagResult = "renamed" | "missing" | "conflict";

/** 当前会话自定义的标签库（按创建时间排序） */
export async function listSessionTags(sessionId: string): Promise<string[]> {
  const { rows } = await getPool().query<{ name: string }>(
    "SELECT name FROM tags WHERE session_id = $1 ORDER BY created_at, name",
    [sessionId],
  );
  return rows.map((row) => row.name);
}

/** 标签是否已存在（自定义标签库或任意截图正在使用） */
export async function tagExists(sessionId: string, name: string): Promise<boolean> {
  const { rows } = await getPool().query(
    `SELECT 1 FROM tags WHERE session_id = $1 AND name = $2
     UNION ALL
     SELECT 1 FROM shots WHERE session_id = $1 AND tags ? $2
     LIMIT 1`,
    [sessionId, name],
  );
  return rows.length > 0;
}

/** 新建标签；已存在时返回 false（重复新建不报错） */
export async function createTag(sessionId: string, name: string): Promise<boolean> {
  if (await tagExists(sessionId, name)) return false;
  await getPool().query(
    "INSERT INTO tags (session_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [sessionId, name],
  );
  return true;
}

/** 重命名标签，并把所有截图里的旧标签替换成新标签 */
export async function renameTag(
  sessionId: string,
  from: string,
  to: string,
): Promise<RenameTagResult> {
  if (from === to) return "renamed";
  if (await tagExists(sessionId, to)) return "conflict";
  if (!(await tagExists(sessionId, from))) return "missing";

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE shots SET tags = COALESCE((
         SELECT jsonb_agg(DISTINCT CASE WHEN value = $2 THEN $3 ELSE value END)
         FROM jsonb_array_elements_text(tags) AS value
       ), '[]'::jsonb)
       WHERE session_id = $1 AND tags ? $2`,
      [sessionId, from, to],
    );
    await client.query("DELETE FROM tags WHERE session_id = $1 AND name = $2", [sessionId, from]);
    await client.query(
      "INSERT INTO tags (session_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [sessionId, to],
    );
    await client.query("COMMIT");
    return "renamed";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** 删除标签，并从所有截图中移除 */
export async function deleteTag(sessionId: string, name: string): Promise<boolean> {
  if (!(await tagExists(sessionId, name))) return false;

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE shots SET tags = COALESCE((
         SELECT jsonb_agg(value)
         FROM jsonb_array_elements_text(tags) AS value
         WHERE value <> $2
       ), '[]'::jsonb)
       WHERE session_id = $1 AND tags ? $2`,
      [sessionId, name],
    );
    await client.query("DELETE FROM tags WHERE session_id = $1 AND name = $2", [sessionId, name]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
