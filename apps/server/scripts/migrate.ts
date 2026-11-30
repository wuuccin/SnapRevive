import "dotenv/config";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("缺少 DATABASE_URL");

const here = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(join(here, "../src/schema.sql"), "utf8");

const pool = new pg.Pool({ connectionString });
await pool.query(sql);
await pool.end();
console.log("migration done");
