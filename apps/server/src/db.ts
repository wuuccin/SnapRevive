import pg from "pg";

// date 列保持 YYYY-MM-DD 字符串，避免时区漂移
pg.types.setTypeParser(1082, (value) => value);

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("缺少 DATABASE_URL");
    pool = new pg.Pool({ connectionString });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
