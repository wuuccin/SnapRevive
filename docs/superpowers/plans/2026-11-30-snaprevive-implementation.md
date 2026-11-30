# SnapRevive 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付一个可公网访问的截图复活器：批量上传截图，视觉模型结构化，自然语言一句话找回并高亮命中内容。

**Architecture:** pnpm monorepo。`packages/shared` 放共享类型与常量；`apps/server` 用 Fastify + PostgreSQL，内含上传、识别队列、检索、演示控制；`apps/web` 用 React + Vite + Tailwind，生产构建后由 server 静态托管，单进程部署。

**Tech Stack:** Node 22、pnpm、TypeScript、Fastify 5、PostgreSQL 18、pg、sharp、Vitest、React 19、Vite 6、Tailwind 3、阿里云百炼 Qwen-VL / text-embedding-v3。

**依据规格：** `docs/superpowers/specs/2026-11-30-snaprevive-design.md`

---

## 0. 执行前须知

以下三件事必须先完成，否则任务无法验证：

1. **模型 Key**：注册阿里云百炼，创建 API Key，开通 Qwen-VL 与 `text-embedding-v3`。
2. **数据库**：本机 PostgreSQL 18 已在 5432 运行，但 `psql` 不在 PATH。用全路径执行：
   ```powershell
   & "D:\PostgreSQL\bin\psql.exe" -U postgres -c "CREATE DATABASE snaprevive;"
   & "D:\PostgreSQL\bin\psql.exe" -U postgres -c "CREATE DATABASE snaprevive_test;"
   ```
   执行时会提示输入 postgres 密码。
3. **环境变量**：复制 `.env.example` 为 `.env`，填入真实密码与 Key。`.env` 已被 git 忽略。

> 所有命令默认在仓库根目录 `d:\workspace\Hackathon\SnapRevive` 执行。

---

## 文件结构

```
snaprevive/
├─ package.json                     根脚本与 workspace
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ .gitignore
├─ .env.example
├─ packages/shared/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/index.ts                  类型、8 类枚举、关键词表
│  └─ src/index.test.ts
├─ apps/server/
│  ├─ package.json
│  ├─ tsconfig.json
│  ├─ vitest.config.ts
│  ├─ src/schema.sql                建表语句
│  ├─ src/db.ts                     pg Pool + 类型解析
│  ├─ src/env.ts                    环境变量读取与校验
│  ├─ src/lib/phash.ts              感知哈希与汉明距离
│  ├─ src/lib/phash.test.ts
│  ├─ src/lib/modelJson.ts          模型 JSON 容错解析与字段归一
│  ├─ src/lib/modelJson.test.ts
│  ├─ src/lib/vision.ts             Qwen-VL 识图
│  ├─ src/lib/vision.test.ts
│  ├─ src/lib/embedding.ts          文本向量
│  ├─ src/lib/embedding.test.ts
│  ├─ src/lib/rerank.ts             大模型重排与解释
│  ├─ src/lib/rerank.test.ts
│  ├─ src/lib/timeHint.ts           中文时间线索解析
│  ├─ src/lib/timeHint.test.ts
│  ├─ src/lib/search.ts             召回、融合、高亮词
│  ├─ src/lib/search.test.ts
│  ├─ src/repo/shots.ts             数据访问层
│  ├─ src/repo/shots.test.ts
│  ├─ src/queue.ts                  通用并发队列
│  ├─ src/queue.test.ts
│  ├─ src/pipeline.ts               上传→识别→入库流水线
│  ├─ src/pipeline.test.ts
│  ├─ src/services/searchService.ts 检索编排与降级
│  ├─ src/services/searchService.test.ts
│  ├─ src/routes/*.ts               接口路由
│  ├─ src/app.ts                    Fastify 应用工厂（依赖注入）
│  ├─ src/app.test.ts
│  ├─ src/index.ts                  启动入口 + 静态托管
│  ├─ scripts/migrate.ts            执行 schema.sql
│  └─ scripts/prepare-seed.ts       离线跑预置数据
└─ apps/web/
   ├─ package.json
   ├─ tsconfig.json
   ├─ vite.config.ts
   ├─ postcss.config.js
   ├─ tailwind.config.js
   ├─ index.html
   └─ src/
      ├─ main.tsx
      ├─ index.css
      ├─ App.tsx
      ├─ api.ts
      ├─ session.ts
      ├─ highlight.ts
      ├─ highlight.test.ts
      ├─ components/SearchBar.tsx
      ├─ components/FilterChips.tsx
      ├─ components/ShotCard.tsx
      ├─ components/ShotGrid.tsx
      ├─ components/UploadDropzone.tsx
      ├─ pages/Workspace.tsx
      ├─ pages/Detail.tsx
      └─ pages/Demo.tsx
```

---

## Task 1: 初始化 monorepo 骨架

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.env.example`

- [ ] **Step 1: 写根 `package.json`**

```json
{
  "name": "snaprevive",
  "private": true,
  "packageManager": "pnpm@12.11.2",
  "scripts": {
    "dev": "pnpm --parallel --filter @snaprevive/server --filter @snaprevive/web dev",
    "build": "pnpm --filter @snaprevive/web build",
    "test": "pnpm -r test",
    "migrate": "pnpm --filter @snaprevive/server migrate",
    "seed:prepare": "pnpm --filter @snaprevive/server seed:prepare",
    "start": "pnpm --filter @snaprevive/server start"
  }
}
```

- [ ] **Step 2: 写 `pnpm-workspace.yaml`**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

- [ ] **Step 3: 写 `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

- [ ] **Step 4: 写 `.gitignore`**

```gitignore
node_modules/
dist/
.env
*.log
.DS_Store
data/uploads/
data/seed/results/
```

- [ ] **Step 5: 写 `.env.example`**

```dotenv
DATABASE_URL=postgres://postgres:你的密码@localhost:5432/snaprevive
TEST_DATABASE_URL=postgres://postgres:你的密码@localhost:5432/snaprevive_test
DASHSCOPE_API_KEY=sk-你的key
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
VISION_MODEL=qwen-vl-max
EMBEDDING_MODEL=text-embedding-v3
RERANK_MODEL=qwen-plus
PORT=3000
SERVE_STATIC=0
UPLOAD_DIR=./data/uploads
```

- [ ] **Step 6: 验证 pnpm 能识别 workspace**

Run: `pnpm -v; pnpm install`
Expected: 打印 `12.11.2`，`pnpm install` 成功（此时还没有子包，属正常）。

- [ ] **Step 7: 提交**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json .gitignore .env.example
git commit -m "chore: 初始化 monorepo 骨架"
```

---

## Task 2: 共享类型与 8 类常量

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`
- Test: `packages/shared/src/index.test.ts`

- [ ] **Step 1: 写 `packages/shared/package.json`**

```json
{
  "name": "@snaprevive/shared",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: 写 `packages/shared/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true,
    "types": []
  },
  "include": ["src"]
}
```

- [ ] **Step 3: 写失败测试 `packages/shared/src/index.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { DOC_TYPES, DOC_TYPE_KEYWORDS, normalizeDocType } from "./index";

describe("文档类型枚举", () => {
  it("固定为 8 类", () => {
    expect(DOC_TYPES).toHaveLength(8);
  });

  it("每个类型都有筛选关键词", () => {
    for (const t of DOC_TYPES) {
      expect(Array.isArray(DOC_TYPE_KEYWORDS[t])).toBe(true);
    }
  });

  it("非法类型回退为其他", () => {
    expect(normalizeDocType("发票")).toBe("其他");
    expect(normalizeDocType(null)).toBe("其他");
    expect(normalizeDocType("订单支付")).toBe("订单支付");
  });
});
```

- [ ] **Step 4: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/shared test`
Expected: FAIL，提示找不到 `./index` 的导出。

- [ ] **Step 5: 写实现 `packages/shared/src/index.ts`**

```ts
export const DOC_TYPES = [
  "聊天记录",
  "通知公告",
  "网页文章",
  "海报活动",
  "订单支付",
  "凭证票据",
  "证件信息",
  "其他",
] as const;

export type DocType = (typeof DOC_TYPES)[number];

export const DEFAULT_DOC_TYPE: DocType = "其他";

export function normalizeDocType(value: unknown): DocType {
  return typeof value === "string" && (DOC_TYPES as readonly string[]).includes(value)
    ? (value as DocType)
    : DEFAULT_DOC_TYPE;
}

export type ShotStatus = "pending" | "processing" | "done" | "failed";

export interface Entity {
  type: string;
  value: string;
  bbox?: [number, number, number, number];
}

export interface Shot {
  id: string;
  sessionId: string;
  filename: string;
  width: number;
  height: number;
  phash: string;
  dupCount: number;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
  status: ShotStatus;
  error: string | null;
  capturedAt: string;
}

export interface SearchHit {
  id: string;
  score: number;
  reason: string;
  highlights: string[];
}

export type SearchMode = "hybrid" | "lexical" | "preset";

export interface SearchResponse {
  results: SearchHit[];
  degraded: boolean;
  mode: SearchMode;
}

export const DOC_TYPE_KEYWORDS: Record<DocType, string[]> = {
  聊天记录: ["聊天", "群", "微信", "消息", "对话"],
  通知公告: ["通知", "公告", "提醒", "截止", "缴费"],
  网页文章: ["文章", "网页", "教程", "攻略", "阅读"],
  海报活动: ["海报", "活动", "报名", "讲座", "演出", "预约"],
  订单支付: ["订单", "支付", "付款", "快递", "物流", "酒店", "机票"],
  凭证票据: ["发票", "报销", "收据", "凭证", "小票"],
  证件信息: ["证件", "身份证", "护照", "驾照", "银行卡"],
  其他: [],
};

export const DUPLICATE_HAMMING_THRESHOLD = 5;
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/shared test`
Expected: PASS，3 个测试通过。

- [ ] **Step 7: 提交**

```bash
git add packages/shared
git commit -m "feat: 添加共享类型与分类枚举"
```

---

## Task 3: 数据库 schema 与迁移脚本

**Files:**
- Create: `apps/server/package.json`
- Create: `apps/server/tsconfig.json`
- Create: `apps/server/vitest.config.ts`
- Create: `apps/server/src/paths.ts`
- Create: `apps/server/src/env.ts`
- Create: `apps/server/src/db.ts`
- Create: `apps/server/src/schema.sql`
- Create: `apps/server/scripts/migrate.ts`

- [ ] **Step 1: 写 `apps/server/package.json`**

```json
{
  "name": "@snaprevive/server",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "start": "tsx src/index.ts",
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "migrate": "tsx scripts/migrate.ts",
    "seed:prepare": "tsx scripts/prepare-seed.ts"
  },
  "dependencies": {
    "@fastify/multipart": "^9.0.1",
    "@fastify/static": "^8.0.3",
    "@snaprevive/shared": "workspace:*",
    "dotenv": "^16.4.7",
    "fastify": "^5.2.0",
    "pg": "^8.13.1",
    "sharp": "^0.33.5"
  },
  "devDependencies": {
    "@types/node": "^22.10.5",
    "@types/pg": "^8.11.10",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: 写 `apps/server/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src", "scripts"]
}
```

- [ ] **Step 3: 写 `apps/server/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 20000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
```

- [ ] **Step 4: 写 `apps/server/src/paths.ts`**

> 关键：`pnpm --filter` 启动时 cwd 是 `apps/server`，所有数据路径必须以仓库根为基准，否则上传目录和预置目录会错位。

```ts
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

export const paths = {
  root,
  data: join(root, "data"),
  uploadDir: join(root, "data/uploads"),
  seedDir: join(root, "data/seed"),
  webDist: join(root, "apps/web/dist"),
};
```

- [ ] **Step 5: 写 `apps/server/src/env.ts`**

```ts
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
```

> 测试只用到数据库时，不要 import `env`，避免强制要求 API Key；测试直接读 `process.env.TEST_DATABASE_URL`。

- [ ] **Step 5: 写 `apps/server/src/db.ts`**

```ts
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
```

- [ ] **Step 6: 写 `apps/server/src/schema.sql`**

```sql
CREATE TABLE IF NOT EXISTS shots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  filename text NOT NULL,
  storage_path text NOT NULL,
  mime text NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  phash char(16) NOT NULL,
  dup_count int NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  doc_type text NOT NULL DEFAULT '其他',
  content_time date,
  location text,
  entities jsonb NOT NULL DEFAULT '[]'::jsonb,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  ocr_text text NOT NULL DEFAULT '',
  embedding jsonb,
  raw_model_output jsonb,
  status text NOT NULL DEFAULT 'pending',
  error text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shots_session ON shots (session_id);
CREATE INDEX IF NOT EXISTS idx_shots_session_phash ON shots (session_id, phash);
CREATE INDEX IF NOT EXISTS idx_shots_status ON shots (status);
```

- [ ] **Step 7: 写 `apps/server/scripts/migrate.ts`**

```ts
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
```

- [ ] **Step 8: 安装依赖并执行迁移**

Run:
```powershell
pnpm install
pnpm migrate
```
Expected: 打印 `migration done`。

- [ ] **Step 9: 验证表结构**

Run:
```powershell
& "D:\PostgreSQL\bin\psql.exe" -U postgres -d snaprevive -c "\d shots"
```
Expected: 输出 `shots` 表字段与 3 个索引。

- [ ] **Step 10: 提交**

```bash
git add apps/server pnpm-lock.yaml
git commit -m "feat: 添加数据库 schema 与迁移脚本"
```

---

## Task 4: 感知哈希与去重判定

**Files:**
- Create: `apps/server/src/lib/phash.ts`
- Test: `apps/server/src/lib/phash.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { computePhash, hammingDistance, isDuplicate } from "./phash";

async function patternImage(kind: "vertical" | "horizontal"): Promise<Buffer> {
  const size = 64;
  const raw = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = kind === "vertical" ? x < size / 2 : true;
      const top = kind === "horizontal" ? y < size / 2 : true;
      const on = kind === "vertical" ? left : top;
      const offset = (y * size + x) * 3;
      const value = on ? 0 : 255;
      raw[offset] = value;
      raw[offset + 1] = value;
      raw[offset + 2] = value;
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
}

describe("感知哈希", () => {
  it("同一张图哈希相同，距离为 0", async () => {
    const buf = await patternImage("vertical");
    const a = await computePhash(buf);
    const b = await computePhash(buf);
    expect(a).toHaveLength(16);
    expect(hammingDistance(a, b)).toBe(0);
  });

  it("结构不同的图距离大于阈值", async () => {
    const a = await computePhash(await patternImage("vertical"));
    const b = await computePhash(await patternImage("horizontal"));
    expect(hammingDistance(a, b)).toBeGreaterThan(5);
    expect(isDuplicate(a, b)).toBe(false);
  });

  it("相同哈希判为重复", () => {
    expect(isDuplicate("0f0f0f0f0f0f0f0f", "0f0f0f0f0f0f0f0f")).toBe(true);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/phash.test.ts`
Expected: FAIL，找不到 `./phash`。

- [ ] **Step 3: 写实现**

```ts
import sharp from "sharp";
import { DUPLICATE_HAMMING_THRESHOLD } from "@snaprevive/shared";

const SIZE = 32;
const LOW = 8;

function buildCosTable(): number[][] {
  const table: number[][] = Array.from({ length: LOW }, () => new Array(SIZE).fill(0));
  for (let u = 0; u < LOW; u++) {
    for (let x = 0; x < SIZE; x++) {
      table[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * SIZE));
    }
  }
  return table;
}

const COS = buildCosTable();

export async function computePhash(input: Buffer): Promise<string> {
  const { data } = await sharp(input)
    .greyscale()
    .resize(SIZE, SIZE, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Array.from(data);

  const coeff: number[] = [];
  for (let u = 0; u < LOW; u++) {
    for (let v = 0; v < LOW; v++) {
      if (u === 0 && v === 0) continue;
      let sum = 0;
      for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
          sum += pixels[x * SIZE + y] * COS[u][x] * COS[v][y];
        }
      }
      coeff.push(sum);
    }
  }

  const sorted = [...coeff].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  let bits = "";
  for (const value of coeff) bits += value > median ? "1" : "0";
  bits = bits.padEnd(64, "0");

  return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
}

export function hammingDistance(a: string, b: string): number {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (x > 0n) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

export function isDuplicate(a: string, b: string, threshold = DUPLICATE_HAMMING_THRESHOLD): boolean {
  return hammingDistance(a, b) <= threshold;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/phash.test.ts`
Expected: PASS，3 个测试通过。

- [ ] **Step 5: 提交**

```bash
git add apps/server/src/lib/phash.ts apps/server/src/lib/phash.test.ts
git commit -m "feat: 添加感知哈希与重复判定"
```

---

## Task 5: 模型 JSON 容错解析

**Files:**
- Create: `apps/server/src/lib/modelJson.ts`
- Test: `apps/server/src/lib/modelJson.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { extractJsonBlock, parseShotFields } from "./modelJson";

describe("模型输出解析", () => {
  it("能从代码块中提取 JSON", () => {
    const raw = '好的，结果如下：\n```json\n{"title":"测试"}\n```\n完毕';
    expect(extractJsonBlock(raw)).toEqual({ title: "测试" });
  });

  it("纯 JSON 直接解析", () => {
    expect(extractJsonBlock('{"a":1}')).toEqual({ a: 1 });
  });

  it("非 JSON 返回 null", () => {
    expect(extractJsonBlock("没有结构化内容")).toBeNull();
  });

  it("缺失字段补默认值", () => {
    const parsed = parseShotFields('{"title":"交材料"}');
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.title).toBe("交材料");
      expect(parsed.value.summary).toBe("");
      expect(parsed.value.docType).toBe("其他");
      expect(parsed.value.entities).toEqual([]);
      expect(parsed.value.tags).toEqual([]);
    }
  });

  it("非法分类回退为其他", () => {
    const parsed = parseShotFields('{"doc_type":"发票"}');
    expect(parsed.ok && parsed.value.docType).toBe("其他");
  });

  it("非法时间置空", () => {
    const parsed = parseShotFields('{"content_time":"下周三"}');
    expect(parsed.ok && parsed.value.contentTime).toBeNull();
  });

  it("实体结构不合法时过滤", () => {
    const parsed = parseShotFields('{"entities":[{"type":"person","value":"张三"},{"bad":1}]}');
    expect(parsed.ok && parsed.value.entities).toEqual([{ type: "person", value: "张三" }]);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/modelJson.test.ts`
Expected: FAIL，找不到 `./modelJson`。

- [ ] **Step 3: 写实现**

```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/modelJson.test.ts`
Expected: PASS，7 个测试通过。

- [ ] **Step 5: 提交**

```bash
git add apps/server/src/lib/modelJson.ts apps/server/src/lib/modelJson.test.ts
git commit -m "feat: 添加模型输出 JSON 容错解析"
```

## Task 6: 视觉模型客户端（Qwen-VL）

**Files:**
- Create: `apps/server/src/lib/modelConfig.ts`
- Create: `apps/server/src/lib/vision.ts`
- Test: `apps/server/src/lib/vision.test.ts`

- [ ] **Step 1: 写 `apps/server/src/lib/modelConfig.ts`**

```ts
export interface ModelConfig {
  apiKey: string;
  baseUrl: string;
}

export function modelConfig(): ModelConfig {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) throw new Error("缺少 DASHSCOPE_API_KEY");
  return {
    apiKey,
    baseUrl: process.env.DASHSCOPE_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
  };
}
```

- [ ] **Step 2: 写失败测试 `apps/server/src/lib/vision.test.ts`**

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeImage, buildVisionBody, extractMessageContent, VISION_PROMPT } from "./vision";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "test-key", baseUrl: "https://example.test/v1" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("视觉模型请求", () => {
  it("请求体包含图片 data URI 与提示词", () => {
    const body = buildVisionBody("abc123", "image/png") as any;
    expect(body.messages[0].content[0].image_url.url).toBe("data:image/png;base64,abc123");
    expect(body.messages[0].content[1].text).toBe(VISION_PROMPT);
  });

  it("能从响应中取出 content", () => {
    expect(extractMessageContent({ choices: [{ message: { content: "hello" } }] })).toBe("hello");
    expect(extractMessageContent({ choices: [] })).toBeNull();
    expect(extractMessageContent(null)).toBeNull();
  });

  it("解析模型返回为结构化字段", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"title":"交材料","doc_type":"聊天记录"}' } }],
    }), { status: 200, headers: { "content-type": "application/json" } })));

    const result = await analyzeImage("abc", "image/png", config);
    expect(result.fields.title).toBe("交材料");
    expect(result.fields.docType).toBe("聊天记录");
    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toBe("https://example.test/v1/chat/completions");
    expect((init as RequestInit).headers).toMatchObject({ authorization: "Bearer test-key" });
  });

  it("非 200 响应抛出错误", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 500 })));
    await expect(analyzeImage("abc", "image/png", config)).rejects.toThrow("500");
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/vision.test.ts`
Expected: FAIL，找不到 `./vision`。

- [ ] **Step 4: 写实现 `apps/server/src/lib/vision.ts`**

```ts
import { parseShotFields, type ParsedShotFields } from "./modelJson";
import { modelConfig, type ModelConfig } from "./modelConfig";

export const VISION_PROMPT = [
  "你是截图信息提取器。请阅读这张截图，只输出一个 JSON 对象，不要输出解释，不要使用 Markdown。",
  "字段要求：",
  "- title：不超过 20 字的标题",
  "- summary：2-3 句中文摘要",
  "- doc_type：必须是以下之一：聊天记录、通知公告、网页文章、海报活动、订单支付、凭证票据、证件信息、其他",
  "- content_time：截图内容中提到的时间，格式 YYYY-MM-DD；只有相对时间时按今天换算；无法确定填 null",
  "- location：地点，没有填 null",
  '- entities：数组，元素为 {"type":"person|org|amount|phone|order_no|url|date","value":"..."}',
  "- tags：3-8 个中文标签",
  "- ocr_text：截图中的完整文字，保持原顺序",
].join("\n");

export interface VisionResult {
  fields: ParsedShotFields;
  raw: unknown;
}

export function buildVisionBody(imageBase64: string, mime: string): unknown {
  return {
    model: process.env.VISION_MODEL ?? "qwen-vl-max",
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${mime};base64,${imageBase64}` } },
          { type: "text", text: VISION_PROMPT },
        ],
      },
    ],
  };
}

export function extractMessageContent(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: { content?: unknown } }).message;
  return typeof message?.content === "string" ? message.content : null;
}

export async function analyzeImage(
  imageBase64: string,
  mime: string,
  config: ModelConfig = modelConfig(),
): Promise<VisionResult> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(buildVisionBody(imageBase64, mime)),
  });

  if (!response.ok) {
    throw new Error(`视觉模型请求失败: ${response.status}`);
  }

  const payload = await response.json();
  const content = extractMessageContent(payload);
  if (!content) throw new Error("视觉模型返回内容为空");

  const parsed = parseShotFields(content);
  if (!parsed.ok) throw new Error(parsed.error);

  return { fields: parsed.value, raw: payload };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/vision.test.ts`
Expected: PASS，4 个测试通过。

- [ ] **Step 6: 提交**

```bash
git add apps/server/src/lib/modelConfig.ts apps/server/src/lib/vision.ts apps/server/src/lib/vision.test.ts
git commit -m "feat: 添加视觉模型客户端"
```

---

## Task 7: 向量与重排客户端

**Files:**
- Create: `apps/server/src/lib/embedding.ts`
- Test: `apps/server/src/lib/embedding.test.ts`
- Create: `apps/server/src/lib/rerank.ts`
- Test: `apps/server/src/lib/rerank.test.ts`

- [ ] **Step 1: 写失败测试 `apps/server/src/lib/embedding.test.ts`**

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { embedTexts } from "./embedding";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "k", baseUrl: "https://example.test/v1" };

afterEach(() => vi.unstubAllGlobals());

describe("文本向量", () => {
  it("按顺序返回向量", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      data: [{ embedding: [0.1, 0.2] }, { embedding: [0.3, 0.4] }],
    }), { status: 200 })));

    const vectors = await embedTexts(["a", "b"], config);
    expect(vectors).toEqual([[0.1, 0.2], [0.3, 0.4]]);
  });

  it("非 200 抛出错误", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 429 })));
    await expect(embedTexts(["a"], config)).rejects.toThrow("429");
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/embedding.test.ts`
Expected: FAIL。

- [ ] **Step 3: 写实现 `apps/server/src/lib/embedding.ts`**

```ts
import { modelConfig, type ModelConfig } from "./modelConfig";

export async function embedTexts(texts: string[], config: ModelConfig = modelConfig()): Promise<number[][]> {
  const response = await fetch(`${config.baseUrl}/embeddings`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.EMBEDDING_MODEL ?? "text-embedding-v3",
      input: texts,
    }),
  });

  if (!response.ok) {
    throw new Error(`向量接口请求失败: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: Array<{ embedding?: number[] }> };
  if (!Array.isArray(payload.data)) throw new Error("向量接口返回格式异常");

  return payload.data.map((item) => {
    if (!Array.isArray(item.embedding)) throw new Error("向量接口缺少 embedding");
    return item.embedding;
  });
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/embedding.test.ts`
Expected: PASS，2 个测试通过。

- [ ] **Step 5: 写失败测试 `apps/server/src/lib/rerank.test.ts`**

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { rerank } from "./rerank";
import type { ModelConfig } from "./modelConfig";

const config: ModelConfig = { apiKey: "k", baseUrl: "https://example.test/v1" };

const candidates = [
  { id: "a", title: "课程通知", summary: "周三交材料", docType: "聊天记录", contentTime: null, entities: [], tags: ["课程"] },
  { id: "b", title: "快递单", summary: "顺丰", docType: "订单支付", contentTime: null, entities: [], tags: ["快递"] },
];

afterEach(() => vi.unstubAllGlobals());

describe("大模型重排", () => {
  it("返回合法的重排结果", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"results":[{"id":"a","score":0.9,"reason":"提到交材料"}]}' } }],
    }), { status: 200 })));

    const result = await rerank("交材料", candidates, config);
    expect(result).toEqual([{ id: "a", score: 0.9, reason: "提到交材料" }]);
  });

  it("请求失败返回 null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 500 })));
    expect(await rerank("交材料", candidates, config)).toBeNull();
  });

  it("非法 JSON 返回 null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: "我无法回答" } }],
    }), { status: 200 })));
    expect(await rerank("交材料", candidates, config)).toBeNull();
  });
});
```

- [ ] **Step 6: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/rerank.test.ts`
Expected: FAIL。

- [ ] **Step 7: 写实现 `apps/server/src/lib/rerank.ts`**

```ts
import type { DocType, Entity } from "@snaprevive/shared";
import { extractJsonBlock } from "./modelJson";
import { modelConfig, type ModelConfig } from "./modelConfig";

export interface RerankCandidate {
  id: string;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  entities: Entity[];
  tags: string[];
}

export interface RerankItem {
  id: string;
  score: number;
  reason: string;
}

export async function rerank(
  query: string,
  candidates: RerankCandidate[],
  config: ModelConfig = modelConfig(),
): Promise<RerankItem[] | null> {
  if (candidates.length === 0) return [];

  const prompt = [
    "你是截图检索重排器。根据用户查询，从候选截图中选出最相关的 1-5 张。",
    '只输出 JSON：{"results":[{"id":"候选id","score":0到1,"reason":"一句中文解释"}]}',
    `用户查询：${query}`,
    `候选：${JSON.stringify(candidates)}`,
  ].join("\n");

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.RERANK_MODEL ?? "qwen-plus",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) return null;

    const payload = await response.json();
    const content = (payload as { choices?: Array<{ message?: { content?: string } }> }).choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;

    const json = extractJsonBlock(content) as { results?: unknown } | null;
    if (!json || !Array.isArray(json.results)) return null;

    const validIds = new Set(candidates.map((c) => c.id));
    const items: RerankItem[] = [];
    for (const item of json.results) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      const id = typeof record.id === "string" ? record.id : "";
      const score = typeof record.score === "number" ? record.score : 0;
      const reason = typeof record.reason === "string" ? record.reason : "";
      if (!validIds.has(id)) continue;
      items.push({ id, score, reason });
    }

    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}
```

- [ ] **Step 8: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/rerank.test.ts`
Expected: PASS，3 个测试通过。

- [ ] **Step 9: 提交**

```bash
git add apps/server/src/lib/embedding.ts apps/server/src/lib/embedding.test.ts apps/server/src/lib/rerank.ts apps/server/src/lib/rerank.test.ts
git commit -m "feat: 添加向量与重排客户端"
```

---

## Task 8: 数据访问层

**Files:**
- Create: `apps/server/src/lib/types.ts`
- Create: `apps/server/src/repo/shots.ts`
- Test: `apps/server/src/repo/shots.test.ts`

- [ ] **Step 1: 写 `apps/server/src/lib/types.ts`**

```ts
import type { DocType, Entity } from "@snaprevive/shared";

export interface IndexedShot {
  id: string;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
  embedding: number[];
  capturedAt: string;
}
```

- [ ] **Step 2: 写失败测试 `apps/server/src/repo/shots.test.ts`**

```ts
import "dotenv/config";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!process.env.DATABASE_URL) throw new Error("缺少 TEST_DATABASE_URL");

const here = dirname(fileURLToPath(import.meta.url));
const schema = readFileSync(join(here, "../schema.sql"), "utf8");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const repo = await import("./shots");

const base = {
  sessionId: "s1",
  filename: "a.png",
  storagePath: "/tmp/a.png",
  mime: "image/png",
  width: 100,
  height: 80,
  phash: "00000000000000ff",
};

beforeAll(async () => {
  await pool.query(schema);
});

beforeEach(async () => {
  await pool.query("TRUNCATE shots");
});

afterAll(async () => {
  await pool.query("TRUNCATE shots");
  await pool.end();
});

describe("截图数据访问", () => {
  it("插入待处理截图", async () => {
    const shot = await repo.insertPendingShot(base);
    expect(shot.id).toMatch(/[0-9a-f-]{36}/);
    expect(shot.status).toBe("pending");
    expect(shot.docType).toBe("其他");
    expect(shot.tags).toEqual([]);
  });

  it("写入识别结果后状态为 done", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.updateShotResult(
      shot.id,
      {
        title: "交材料",
        summary: "周三前提交",
        docType: "聊天记录",
        contentTime: "2026-11-18",
        location: null,
        entities: [{ type: "person", value: "学习委员" }],
        tags: ["课程"],
        ocrText: "周三前交材料",
      },
      [0.1, 0.2],
      { ok: true },
    );

    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.status).toBe("done");
    expect(loaded?.title).toBe("交材料");
    expect(loaded?.contentTime).toBe("2026-11-18");
    expect(loaded?.tags).toEqual(["课程"]);
  });

  it("失败标记写入错误信息", async () => {
    const shot = await repo.insertPendingShot(base);
    await repo.markShotFailed(shot.id, "模型超时");
    const loaded = await repo.getShotById(shot.id, "s1");
    expect(loaded?.status).toBe("failed");
    expect(loaded?.error).toBe("模型超时");
  });

  it("同一 session 内按汉明距离判重", async () => {
    const shot = await repo.insertPendingShot(base);
    const dup = await repo.findDuplicate("s1", "00000000000000fe");
    expect(dup?.id).toBe(shot.id);
    expect(await repo.findDuplicate("s2", "00000000000000fe")).toBeNull();
  });

  it("不同 session 的数据彼此隔离", async () => {
    await repo.insertPendingShot(base);
    expect(await repo.listShots("s2")).toHaveLength(0);
    expect(await repo.listShots("s1")).toHaveLength(1);
  });

  it("loadIndexShots 只返回已完成且有向量的记录", async () => {
    const pending = await repo.insertPendingShot(base);
    const done = await repo.insertPendingShot({ ...base, filename: "b.png", phash: "1111111111111111" });
    await repo.updateShotResult(done.id, {
      title: "快递", summary: "", docType: "订单支付", contentTime: null,
      location: null, entities: [], tags: [], ocrText: "顺丰",
    }, [1, 0, 0], {});

    const index = await repo.loadIndexShots("s1");
    expect(index).toHaveLength(1);
    expect(index[0].id).toBe(done.id);
    expect(index.some((s) => s.id === pending.id)).toBe(false);
  });

  it("删除 session 会清空该 session 的全部数据", async () => {
    await repo.insertPendingShot(base);
    await repo.deleteSession("s1");
    expect(await repo.listShots("s1")).toHaveLength(0);
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/repo/shots.test.ts`
Expected: FAIL，找不到 `./shots`。

- [ ] **Step 4: 写实现 `apps/server/src/repo/shots.ts`**

```ts
import type { Entity, Shot, ShotStatus } from "@snaprevive/shared";
import { normalizeDocType } from "@snaprevive/shared";
import { getPool } from "../db";
import { isDuplicate } from "../lib/phash";
import type { ParsedShotFields } from "../lib/modelJson";
import type { IndexedShot } from "../lib/types";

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
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/repo/shots.test.ts`
Expected: PASS，7 个测试通过（需 `TEST_DATABASE_URL` 已配置且 `snaprevive_test` 库存在）。

- [ ] **Step 6: 提交**

```bash
git add apps/server/src/lib/types.ts apps/server/src/repo
git commit -m "feat: 添加截图数据访问层"
```

---

## Task 9: 并发队列与识别流水线

**Files:**
- Create: `apps/server/src/queue.ts`
- Test: `apps/server/src/queue.test.ts`
- Create: `apps/server/src/pipeline.ts`
- Test: `apps/server/src/pipeline.test.ts`

- [ ] **Step 1: 写失败测试 `apps/server/src/queue.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { createQueue } from "./queue";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("并发队列", () => {
  it("并发不超过上限", async () => {
    let active = 0;
    let peak = 0;
    const queue = createQueue(async () => {
      active++;
      peak = Math.max(peak, active);
      await sleep(20);
      active--;
    }, 2);

    for (let i = 0; i < 6; i++) queue.push(i);
    await sleep(120);
    expect(peak).toBeLessThanOrEqual(2);
    expect(peak).toBeGreaterThan(0);
  });

  it("单个任务失败不阻塞后续任务", async () => {
    const done: number[] = [];
    const queue = createQueue(async (item: number) => {
      if (item === 1) throw new Error("boom");
      done.push(item);
    }, 1);

    queue.push(1);
    queue.push(2);
    queue.push(3);
    await sleep(60);
    expect(done).toEqual([2, 3]);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/queue.test.ts`
Expected: FAIL。

- [ ] **Step 3: 写实现 `apps/server/src/queue.ts`**

```ts
export interface Queue<T> {
  push(item: T): void;
  size(): number;
}

export function createQueue<T>(worker: (item: T) => Promise<void>, concurrency = 3): Queue<T> {
  const pending: T[] = [];
  let active = 0;

  function next(): void {
    while (active < concurrency && pending.length > 0) {
      const item = pending.shift() as T;
      active++;
      worker(item)
        .catch(() => undefined)
        .finally(() => {
          active--;
          next();
        });
    }
  }

  return {
    push(item: T) {
      pending.push(item);
      next();
    },
    size() {
      return pending.length + active;
    },
  };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/queue.test.ts`
Expected: PASS，2 个测试通过。

- [ ] **Step 5: 写失败测试 `apps/server/src/pipeline.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { createPipeline, shotText } from "./pipeline";
import type { ParsedShotFields } from "./lib/modelJson";

const fields: ParsedShotFields = {
  title: "交材料",
  summary: "周三前提交",
  docType: "聊天记录",
  contentTime: "2026-11-18",
  location: null,
  entities: [{ type: "person", value: "学习委员" }],
  tags: ["课程"],
  ocrText: "周三前交材料",
};

async function waitFor(check: () => boolean, timeout = 1000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeout) throw new Error("等待超时");
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe("识别流水线", () => {
  it("成功时写入识别结果", async () => {
    const updated: Array<{ id: string; title: string }> = [];
    const pipeline = createPipeline({
      analyze: async () => ({ fields, raw: {} }),
      embed: async () => [[0.1, 0.2]],
      repo: {
        updateShotResult: async (id, result) => { updated.push({ id, title: result.title }); },
        markShotFailed: async () => undefined,
      },
    }, 2);

    pipeline.push({ shotId: "shot-1", buffer: Buffer.from("x"), mime: "image/png" });
    await waitFor(() => updated.length === 1);
    expect(updated[0]).toEqual({ id: "shot-1", title: "交材料" });
  });

  it("失败时标记错误且不抛出", async () => {
    const failed: Array<{ id: string; error: string }> = [];
    const pipeline = createPipeline({
      analyze: async () => { throw new Error("模型超时"); },
      embed: async () => [[0]],
      repo: {
        updateShotResult: async () => undefined,
        markShotFailed: async (id, error) => { failed.push({ id, error }); },
      },
    }, 1);

    pipeline.push({ shotId: "shot-2", buffer: Buffer.from("x"), mime: "image/png" });
    await waitFor(() => failed.length === 1);
    expect(failed[0].id).toBe("shot-2");
    expect(failed[0].error).toBe("模型超时");
  });

  it("待向量化的文本包含关键字段", () => {
    const text = shotText(fields);
    expect(text).toContain("交材料");
    expect(text).toContain("学习委员");
    expect(text).toContain("课程");
  });
});
```

- [ ] **Step 6: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/pipeline.test.ts`
Expected: FAIL。

- [ ] **Step 7: 写实现 `apps/server/src/pipeline.ts`**

```ts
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
```

- [ ] **Step 8: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/queue.test.ts src/pipeline.test.ts`
Expected: PASS，5 个测试通过。

- [ ] **Step 9: 提交**

```bash
git add apps/server/src/queue.ts apps/server/src/queue.test.ts apps/server/src/pipeline.ts apps/server/src/pipeline.test.ts
git commit -m "feat: 添加并发队列与识别流水线"
```

---

## Task 10: 时间线索与检索算法

**Files:**
- Create: `apps/server/src/lib/timeHint.ts`
- Test: `apps/server/src/lib/timeHint.test.ts`
- Create: `apps/server/src/lib/search.ts`
- Test: `apps/server/src/lib/search.test.ts`

- [ ] **Step 1: 写失败测试 `apps/server/src/lib/timeHint.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { parseTimeHint } from "./timeHint";

const now = new Date(2026, 10, 30); // 2026-11-30 本地时间

describe("中文时间线索", () => {
  it("上个月", () => {
    expect(parseTimeHint("上个月那张截图", now)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });

  it("昨天", () => {
    expect(parseTimeHint("昨天存的", now)).toEqual({ from: "2026-11-29", to: "2026-11-29" });
  });

  it("今天", () => {
    expect(parseTimeHint("今天的通知", now)).toEqual({ from: "2026-11-30", to: "2026-11-30" });
  });

  it("没有时间线索返回 null", () => {
    expect(parseTimeHint("那个很贵的酒店订单", now)).toBeNull();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/timeHint.test.ts`
Expected: FAIL。

- [ ] **Step 3: 写实现 `apps/server/src/lib/timeHint.ts`**

```ts
export interface DateRange {
  from: string;
  to: string;
}

function format(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function range(start: Date, end: Date): DateRange {
  return { from: format(start), to: format(end) };
}

export function parseTimeHint(query: string, now = new Date()): DateRange | null {
  const year = now.getFullYear();
  const month = now.getMonth();

  if (query.includes("上个月")) {
    return range(new Date(year, month - 1, 1), new Date(year, month, 0));
  }
  if (query.includes("这个月") || query.includes("本月")) {
    return range(new Date(year, month, 1), new Date(year, month + 1, 0));
  }
  if (query.includes("上周")) {
    const day = now.getDay() === 0 ? 7 : now.getDay();
    const monday = new Date(year, month, now.getDate() - day - 6);
    return range(monday, new Date(year, month, now.getDate() - day));
  }
  if (query.includes("本周") || query.includes("这周")) {
    const day = now.getDay() === 0 ? 7 : now.getDay();
    return range(new Date(year, month, now.getDate() - day + 1), now);
  }
  if (query.includes("昨天")) {
    const yesterday = new Date(year, month, now.getDate() - 1);
    return range(yesterday, yesterday);
  }
  if (query.includes("今天")) {
    return range(now, now);
  }
  return null;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/timeHint.test.ts`
Expected: PASS，4 个测试通过。

- [ ] **Step 5: 写失败测试 `apps/server/src/lib/search.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { cosine, fuse, highlightTerms, lexicalScore, ngrams } from "./search";
import type { IndexedShot } from "./types";

function shot(partial: Partial<IndexedShot> & { id: string }): IndexedShot {
  return {
    id: partial.id,
    title: partial.title ?? "",
    summary: partial.summary ?? "",
    docType: partial.docType ?? "其他",
    contentTime: partial.contentTime ?? null,
    location: partial.location ?? null,
    entities: partial.entities ?? [],
    tags: partial.tags ?? [],
    ocrText: partial.ocrText ?? "",
    embedding: partial.embedding ?? [0, 0],
    capturedAt: partial.capturedAt ?? "2026-11-01T00:00:00.000Z",
  };
}

describe("余弦相似度", () => {
  it("相同向量为 1", () => {
    expect(cosine([1, 2], [1, 2])).toBeCloseTo(1);
  });

  it("正交向量为 0", () => {
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("零向量返回 0", () => {
    expect(cosine([0, 0], [1, 1])).toBe(0);
  });
});

describe("关键词打分与融合", () => {
  const material = shot({
    id: "a",
    title: "下周三前交材料",
    summary: "班级群通知",
    tags: ["课程"],
    ocrText: "周三前把材料交给学习委员",
    embedding: [1, 0],
    contentTime: "2026-10-15",
  });
  const hotel = shot({
    id: "b",
    title: "酒店订单",
    summary: "杭州某酒店 1888 元",
    tags: ["酒店", "杭州"],
    ocrText: "订单金额 1888",
    embedding: [0, 1],
    contentTime: "2026-10-20",
  });

  it("标题命中得分高于仅在正文命中", () => {
    expect(lexicalScore("交材料", material)).toBeGreaterThan(0);
    expect(lexicalScore("完全不相关", material)).toBe(0);
  });

  it("向量相近的排在前面", () => {
    const ranked = fuse("周三交材料", [1, 0], [hotel, material], new Date(2026, 10, 30));
    expect(ranked[0].shot.id).toBe("a");
  });

  it("时间线索会提升区间内截图", () => {
    const ranked = fuse("上个月那张酒店订单", [0, 1], [material, hotel], new Date(2026, 10, 30));
    expect(ranked[0].shot.id).toBe("b");
  });

  it("高亮词来自查询且能在文本中找到", () => {
    const terms = highlightTerms("交材料", [material]);
    expect(terms.length).toBeGreaterThan(0);
    expect(terms.some((t) => material.title.includes(t))).toBe(true);
  });

  it("ngram 拆分中文", () => {
    expect(ngrams("交材料", 2)).toEqual(["交材", "材料"]);
  });
});
```

- [ ] **Step 6: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/lib/search.test.ts`
Expected: FAIL。

- [ ] **Step 7: 写实现 `apps/server/src/lib/search.ts`**

```ts
import { DOC_TYPE_KEYWORDS } from "@snaprevive/shared";
import { parseTimeHint } from "./timeHint";
import type { IndexedShot } from "./types";

export function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function ngrams(text: string, n = 2): string[] {
  const clean = text.replace(/[\s，。！？、,.!?;；:："'“”‘’（）()【】\[\]]/g, "");
  const result = new Set<string>();
  for (let i = 0; i + n <= clean.length; i++) {
    result.add(clean.slice(i, i + n));
  }
  return [...result];
}

function countHits(text: string, terms: string[]): number {
  let hits = 0;
  for (const term of terms) {
    if (term && text.includes(term)) hits++;
  }
  return hits;
}

/**
 * 词法分：标题/标签权重 3，摘要/实体 2，正文 1，再按查询词数量归一。
 */
export function lexicalScore(query: string, shot: IndexedShot): number {
  const terms = ngrams(query, 2);
  if (terms.length === 0) return 0;

  const titleHits = countHits(shot.title, terms);
  const tagHits = countHits(shot.tags.join(" "), terms);
  const summaryHits = countHits(shot.summary, terms);
  const entityHits = countHits(shot.entities.map((e) => e.value).join(" "), terms);
  const ocrHits = countHits(shot.ocrText, terms);

  const score = (titleHits * 3 + tagHits * 3 + summaryHits * 2 + entityHits * 2 + ocrHits) / (terms.length * 3);
  return Math.min(1, score);
}

function typeScore(query: string, shot: IndexedShot): number {
  if (query.includes(shot.docType)) return 1;
  return DOC_TYPE_KEYWORDS[shot.docType].some((keyword) => query.includes(keyword)) ? 1 : 0;
}

function recencyScore(capturedAt: string, now: Date): number {
  const days = (now.getTime() - new Date(capturedAt).getTime()) / 86400000;
  return 1 - Math.min(Math.max(days, 0) / 365, 1);
}

function inRange(date: string | null, from: string, to: string): boolean {
  if (!date) return false;
  return date >= from && date <= to;
}

export interface RankedShot {
  shot: IndexedShot;
  score: number;
}

export function fuse(
  query: string,
  queryEmbedding: number[] | null,
  shots: IndexedShot[],
  now = new Date(),
): RankedShot[] {
  const hint = parseTimeHint(query, now);

  const ranked = shots.map((shot) => {
    const vector = queryEmbedding ? cosine(queryEmbedding, shot.embedding) : 0;
    const lexical = lexicalScore(query, shot);
    const type = typeScore(query, shot);
    const hinted = hint
      ? inRange(shot.contentTime, hint.from, hint.to) || inRange(shot.capturedAt.slice(0, 10), hint.from, hint.to)
      : false;
    const recency = hinted ? 1 : recencyScore(shot.capturedAt, now);

    const score = 0.6 * vector + 0.2 * lexical + 0.1 * recency + 0.1 * type;
    return { shot, score };
  });

  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * 从查询中提取能在结果里命中的短词，用于前端高亮。
 */
export function highlightTerms(query: string, shots: IndexedShot[]): string[] {
  const candidates = ngrams(query, 2)
    .concat(ngrams(query, 3))
    .filter((term) => term.length >= 2);

  const corpus = shots.map((s) => `${s.title}\n${s.summary}\n${s.ocrText}`).join("\n");
  const found = candidates.filter((term) => corpus.includes(term));
  return [...new Set(found)].sort((a, b) => b.length - a.length).slice(0, 5);
}
```

- [ ] **Step 8: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/lib/timeHint.test.ts src/lib/search.test.ts`
Expected: PASS，10 个测试通过。

- [ ] **Step 9: 提交**

```bash
git add apps/server/src/lib/timeHint.ts apps/server/src/lib/timeHint.test.ts apps/server/src/lib/search.ts apps/server/src/lib/search.test.ts
git commit -m "feat: 添加时间线索解析与检索算法"
```

## Task 11: 检索服务、HTTP 接口与应用工厂

**Files:**
- Create: `apps/server/src/services/searchService.ts`
- Test: `apps/server/src/services/searchService.test.ts`
- Create: `apps/server/src/routes/session.ts`
- Create: `apps/server/src/routes/uploads.ts`
- Create: `apps/server/src/routes/shots.ts`
- Create: `apps/server/src/routes/search.ts`
- Create: `apps/server/src/routes/demo.ts`
- Create: `apps/server/src/app.ts`
- Create: `apps/server/src/index.ts`
- Test: `apps/server/src/app.test.ts`
- Modify: `apps/server/src/repo/shots.ts`（新增 `getShotImage`）

- [ ] **Step 1: 在 `apps/server/src/repo/shots.ts` 末尾新增取图函数**

```ts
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
```

- [ ] **Step 2: 写失败测试 `apps/server/src/services/searchService.test.ts`**

```ts
import { describe, expect, it, vi } from "vitest";
import { createSearchService } from "./searchService";
import type { IndexedShot } from "../lib/types";

const shot: IndexedShot = {
  id: "a", title: "下周三前交材料", summary: "班级群", docType: "聊天记录",
  contentTime: "2026-10-15", location: null, entities: [], tags: ["课程"],
  ocrText: "周三前交材料", embedding: [1, 0], capturedAt: "2026-10-15T00:00:00.000Z",
};

describe("检索服务", () => {
  it("没有数据时返回空结果", async () => {
    const search = createSearchService({
      loadShots: async () => [],
      embed: async () => [[1, 0]],
      rerank: async () => [],
    });
    const res = await search("s1", "交材料");
    expect(res.results).toEqual([]);
  });

  it("重排成功时采用模型顺序与解释", async () => {
    const search = createSearchService({
      loadShots: async () => [shot],
      embed: async () => [[1, 0]],
      rerank: async () => [{ id: "a", score: 0.92, reason: "提到下周三交材料" }],
    });
    const res = await search("s1", "周三交材料");
    expect(res.degraded).toBe(false);
    expect(res.mode).toBe("hybrid");
    expect(res.results[0].reason).toBe("提到下周三交材料");
  });

  it("向量与重排都失败时走预置结果", async () => {
    const preset = { results: [{ id: "a", score: 1, reason: "预置", highlights: [] }], degraded: true, mode: "preset" as const };
    const search = createSearchService({
      loadShots: async () => [shot],
      embed: async () => { throw new Error("down"); },
      rerank: async () => null,
      preset: (query) => (query === "周三交材料" ? preset : null),
    });
    const res = await search("s1", "周三交材料");
    expect(res.mode).toBe("preset");
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/services/searchService.test.ts`
Expected: FAIL。

- [ ] **Step 4: 写实现 `apps/server/src/services/searchService.ts`**

```ts
import type { SearchHit, SearchResponse } from "@snaprevive/shared";
import { fuse, highlightTerms } from "../lib/search";
import type { IndexedShot } from "../lib/types";

export interface SearchDeps {
  loadShots: (sessionId: string) => Promise<IndexedShot[]>;
  embed: (texts: string[]) => Promise<number[][]>;
  rerank: (
    query: string,
    candidates: Array<Pick<IndexedShot, "id" | "title" | "summary" | "docType" | "contentTime" | "entities" | "tags">>,
  ) => Promise<Array<{ id: string; score: number; reason: string }> | null>;
  preset?: (query: string) => SearchResponse | null;
}

function pickHighlights(terms: string[], shot: IndexedShot): string[] {
  const corpus = `${shot.title}\n${shot.summary}\n${shot.ocrText}`;
  return terms.filter((term) => corpus.includes(term)).slice(0, 3);
}

export function createSearchService(deps: SearchDeps) {
  return async function search(sessionId: string, query: string): Promise<SearchResponse> {
    const shots = await deps.loadShots(sessionId);
    if (shots.length === 0) return { results: [], degraded: false, mode: "hybrid" };

    let queryEmbedding: number[] | null = null;
    try {
      queryEmbedding = (await deps.embed([query]))[0] ?? null;
    } catch {
      queryEmbedding = null;
    }

    const fused = fuse(query, queryEmbedding, shots);
    const terms = highlightTerms(query, fused.slice(0, 20).map((r) => r.shot));

    let items: SearchHit[] = fused.slice(0, 5).map(({ shot, score }) => ({
      id: shot.id,
      score,
      reason: "",
      highlights: pickHighlights(terms, shot),
    }));

    const rearranged = await deps.rerank(
      query,
      fused.slice(0, 20).map(({ shot: s }) => ({
        id: s.id, title: s.title, summary: s.summary, docType: s.docType,
        contentTime: s.contentTime, entities: s.entities, tags: s.tags,
      })),
    );

    if (rearranged) {
      const byId = new Map(items.map((item) => [item.id, item]));
      const ordered: SearchHit[] = [];
      for (const item of rearranged) {
        const base = byId.get(item.id);
        if (!base) continue;
        ordered.push({ ...base, score: item.score, reason: item.reason });
        byId.delete(item.id);
      }
      for (const leftover of byId.values()) ordered.push(leftover);
      items = ordered.slice(0, 5);
    } else if (!queryEmbedding && deps.preset) {
      const preset = deps.preset(query);
      if (preset) return preset;
    }

    return {
      results: items,
      degraded: !rearranged,
      mode: queryEmbedding ? "hybrid" : "lexical",
    };
  };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/services/searchService.test.ts`
Expected: PASS，3 个测试通过。

- [ ] **Step 6: 写接口层（5 个文件）**

`apps/server/src/routes/session.ts`：

```ts
import type { FastifyRequest } from "fastify";

export function sessionIdFrom(request: FastifyRequest): string | null {
  const header = request.headers["x-session-id"];
  if (typeof header === "string" && header.trim()) return header.trim();
  const query = (request.query as { session?: string } | undefined)?.session;
  return typeof query === "string" && query.trim() ? query.trim() : null;
}
```

`apps/server/src/routes/uploads.ts`：

```ts
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { computePhash } from "../lib/phash";
import { findDuplicate, incrementDupCount, insertPendingShot } from "../repo/shots";
import type { PipelineJob } from "../pipeline";
import type { Queue } from "../queue";
import { sessionIdFrom } from "./session";

export function registerUploadRoutes(
  app: FastifyInstance,
  deps: { uploadDir: string; pipeline: Queue<PipelineJob> },
): void {
  app.post("/api/uploads", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });

    const ids: string[] = [];
    for await (const part of request.files()) {
      if (!part.mimetype.startsWith("image/")) {
        part.file.resume();
        continue;
      }
      const buffer = await part.toBuffer();
      if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) continue;

      const metadata = await sharp(buffer).metadata();
      const phash = await computePhash(buffer);
      const duplicate = await findDuplicate(sessionId, phash);
      if (duplicate) {
        await incrementDupCount(duplicate.id);
        ids.push(duplicate.id);
        continue;
      }

      const id = randomUUID();
      const ext = part.mimetype.split("/")[1] ?? "png";
      const storagePath = join(deps.uploadDir, `${id}.${ext}`);
      await writeFile(storagePath, buffer);
      await insertPendingShot({
        sessionId,
        filename: part.filename,
        storagePath,
        mime: part.mimetype,
        width: metadata.width ?? 0,
        height: metadata.height ?? 0,
        phash,
      });
      deps.pipeline.push({ shotId: id, buffer, mime: part.mimetype });
      ids.push(id);
    }

    return { ids };
  });
}
```

`apps/server/src/routes/shots.ts`：

```ts
import { createReadStream } from "node:fs";
import type { FastifyInstance } from "fastify";
import { getShotById, getShotImage, listShots } from "../repo/shots";
import { sessionIdFrom } from "./session";

export function registerShotRoutes(app: FastifyInstance): void {
  app.get("/api/shots", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    return { shots: await listShots(sessionId) };
  });

  app.get("/api/shots/:id", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const shot = await getShotById(id, sessionId);
    return shot ?? reply.code(404).send({ error: "不存在" });
  });

  app.get("/api/shots/:id/image", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { id } = request.params as { id: string };
    const image = await getShotImage(id, sessionId);
    if (!image) return reply.code(404).send({ error: "不存在" });
    reply.type(image.mime);
    return reply.send(createReadStream(image.path));
  });
}
```

`apps/server/src/routes/search.ts`：

```ts
import type { FastifyInstance } from "fastify";
import type { SearchResponse } from "@snaprevive/shared";
import { sessionIdFrom } from "./session";

export function registerSearchRoutes(
  app: FastifyInstance,
  deps: { search: (sessionId: string, query: string) => Promise<SearchResponse> },
): void {
  app.post("/api/search", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    const { query } = (request.body ?? {}) as { query?: unknown };
    if (typeof query !== "string" || !query.trim()) {
      return reply.code(400).send({ error: "查询不能为空" });
    }
    return deps.search(sessionId, query.trim());
  });
}
```

`apps/server/src/routes/demo.ts`：

```ts
import type { FastifyInstance } from "fastify";
import { sessionIdFrom } from "./session";

export function registerDemoRoutes(
  app: FastifyInstance,
  deps: { resetSession: (sessionId: string) => Promise<void> },
): void {
  app.post("/api/demo/reset", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    await deps.resetSession(sessionId);
    return { ok: true };
  });
}
```

- [ ] **Step 7: 写 `apps/server/src/app.ts`**

```ts
import { join } from "node:path";
import Fastify, { type FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import type { SearchResponse } from "@snaprevive/shared";
import type { PipelineJob } from "./pipeline";
import type { Queue } from "./queue";
import { registerDemoRoutes } from "./routes/demo";
import { registerSearchRoutes } from "./routes/search";
import { registerShotRoutes } from "./routes/shots";
import { registerUploadRoutes } from "./routes/uploads";

export interface AppDeps {
  pipeline: Queue<PipelineJob>;
  search: (sessionId: string, query: string) => Promise<SearchResponse>;
  resetSession: (sessionId: string) => Promise<void>;
  uploadDir: string;
  staticDir?: string;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.register(multipart, { limits: { fileSize: 10 * 1024 * 1024, files: 20 } });
  registerUploadRoutes(app, { uploadDir: deps.uploadDir, pipeline: deps.pipeline });
  registerShotRoutes(app);
  registerSearchRoutes(app, { search: deps.search });
  registerDemoRoutes(app, { resetSession: deps.resetSession });
  app.get("/api/health", async () => ({ ok: true }));

  if (deps.staticDir) {
    app.register(fastifyStatic, { root: join(deps.staticDir), prefix: "/" });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) return reply.code(404).send({ error: "不存在" });
      return reply.sendFile("index.html");
    });
  }

  return app;
}
```

- [ ] **Step 8: 写失败测试 `apps/server/src/app.test.ts`**

```ts
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "./app";

async function makeApp() {
  const uploadDir = await mkdtemp(join(tmpdir(), "snaprevive-"));
  return buildApp({
    pipeline: { push: vi.fn(), size: () => 0 },
    search: async () => ({ results: [], degraded: false, mode: "hybrid" }),
    resetSession: vi.fn(async () => undefined),
    uploadDir,
  });
}

describe("HTTP 接口", () => {
  it("健康检查", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    await app.close();
  });

  it("缺少 session 时拒绝上传", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/uploads" });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it("搜索空查询返回 400", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST", url: "/api/search",
      headers: { "x-session-id": "s1" },
      payload: { query: "  " },
    });
    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it("正常搜索透传 session 与查询", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST", url: "/api/search",
      headers: { "x-session-id": "s1" },
      payload: { query: "交材料" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ results: [], degraded: false, mode: "hybrid" });
    await app.close();
  });

  it("重置调用注入的 resetSession", async () => {
    const resetSession = vi.fn(async () => undefined);
    const app = buildApp({
      pipeline: { push: vi.fn(), size: () => 0 },
      search: async () => ({ results: [], degraded: false, mode: "hybrid" }),
      resetSession,
      uploadDir: await mkdtemp(join(tmpdir(), "snaprevive-")),
    });
    const res = await app.inject({
      method: "POST", url: "/api/demo/reset",
      headers: { "x-session-id": "s1" },
    });
    expect(res.statusCode).toBe(200);
    expect(resetSession).toHaveBeenCalledWith("s1");
    await app.close();
  });
});
```

- [ ] **Step 9: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/app.test.ts`
Expected: FAIL，找不到 `./app`。

- [ ] **Step 10: 写启动入口 `apps/server/src/index.ts`**

```ts
import { mkdir } from "node:fs/promises";
import { buildApp } from "./app";
import { env } from "./env";
import { embedTexts } from "./lib/embedding";
import { rerank } from "./lib/rerank";
import { analyzeImage } from "./lib/vision";
import { createPipeline } from "./pipeline";
import * as repo from "./repo/shots";
import { createSearchService } from "./services/searchService";

await mkdir(env.uploadDir, { recursive: true });

const pipeline = createPipeline(
  {
    analyze: (buffer, mime) => analyzeImage(buffer.toString("base64"), mime),
    embed: embedTexts,
    repo,
  },
  3,
);

const search = createSearchService({
  loadShots: repo.loadIndexShots,
  embed: embedTexts,
  rerank,
});

const app = buildApp({
  pipeline,
  search,
  resetSession: repo.deleteSession,
  uploadDir: env.uploadDir,
  staticDir: env.serveStatic ? env.staticDir : undefined,
});

await app.listen({ port: env.port, host: "0.0.0.0" });
console.log(`SnapRevive server listening on http://localhost:${env.port}`);
```

- [ ] **Step 11: 运行全部服务端测试**

Run: `pnpm --filter @snaprevive/server test`
Expected: 全部 PASS（数据库相关测试需要 `TEST_DATABASE_URL`）。

- [ ] **Step 12: 提交**

```bash
git add apps/server/src
git commit -m "feat: 添加检索服务与 HTTP 接口"
```

---

## Task 12: 前端骨架、API 客户端与高亮工具

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/postcss.config.js`
- Create: `apps/web/tailwind.config.js`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/index.css`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/session.ts`
- Create: `apps/web/src/api.ts`
- Create: `apps/web/src/highlight.ts`
- Test: `apps/web/src/highlight.test.ts`
- Create: `apps/web/src/test/setup.ts`

- [ ] **Step 1: 写 `apps/web/package.json`**

```json
{
  "name": "@snaprevive/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@snaprevive/shared": "workspace:*",
    "qrcode": "^1.5.4",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.1.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.5.2",
    "@types/qrcode": "^1.5.5",
    "@types/react": "^19.0.2",
    "@types/react-dom": "^19.0.2",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "jsdom": "^25.0.1",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.7.2",
    "vite": "^6.0.7",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: 写配置与入口**

`apps/web/tsconfig.json`：

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "types": ["vite/client"],
    "noEmit": true
  },
  "include": ["src"]
}
```

`apps/web/vite.config.ts`：

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3000" },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
  },
});
```

`apps/web/postcss.config.js`：

```js
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

`apps/web/tailwind.config.js`：

```js
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
```

`apps/web/index.html`：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SnapRevive 截图复活器</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`apps/web/src/index.css`：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background: #f7f7f8;
  color: #171717;
}
```

`apps/web/src/main.tsx`：

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
```

`apps/web/src/test/setup.ts`：

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 3: 写 `apps/web/src/session.ts` 与 `apps/web/src/api.ts`**

`session.ts`：

```ts
const KEY = "snaprevive_session";

export function getSessionId(): string {
  const fromUrl = new URL(window.location.href).searchParams.get("session");
  if (fromUrl) {
    localStorage.setItem(KEY, fromUrl);
    return fromUrl;
  }
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
```

`api.ts`：

```ts
import type { SearchResponse, Shot } from "@snaprevive/shared";
import { getSessionId } from "./session";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "x-session-id": getSessionId(),
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as T;
}

export const api = {
  listShots: () => request<{ shots: Shot[] }>("/api/shots"),
  upload: (files: File[]) => {
    const form = new FormData();
    for (const file of files) form.append("files", file);
    return request<{ ids: string[] }>("/api/uploads", { method: "POST", body: form });
  },
  search: (query: string) =>
    request<SearchResponse>("/api/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query }),
    }),
  getShot: (id: string) => request<Shot>(`/api/shots/${id}`),
  imageUrl: (id: string) =>
    `/api/shots/${id}/image?session=${encodeURIComponent(getSessionId())}`,
  reset: () => request<{ ok: true }>("/api/demo/reset", { method: "POST" }),
};
```

- [ ] **Step 4: 写失败测试 `apps/web/src/highlight.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { splitByTerms } from "./highlight";

describe("高亮切分", () => {
  it("命中词被标记", () => {
    expect(splitByTerms("下周三前提交材料", ["周三", "材料"])).toEqual([
      { text: "下", hit: false },
      { text: "周三", hit: true },
      { text: "前提交", hit: false },
      { text: "材料", hit: true },
    ]);
  });

  it("没有命中词时原样返回", () => {
    expect(splitByTerms("普通文本", [])).toEqual([{ text: "普通文本", hit: false }]);
  });

  it("特殊字符不会破坏正则", () => {
    expect(splitByTerms("a+b", ["+"])).toEqual([
      { text: "a", hit: false },
      { text: "+", hit: true },
      { text: "b", hit: false },
    ]);
  });
});
```

- [ ] **Step 5: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/web test src/highlight.test.ts`
Expected: FAIL。

- [ ] **Step 6: 写实现 `apps/web/src/highlight.ts`**

```ts
export interface Segment {
  text: string;
  hit: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitByTerms(text: string, terms: string[]): Segment[] {
  const valid = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (valid.length === 0) return [{ text, hit: false }];

  const pattern = new RegExp(`(${valid.map(escapeRegExp).join("|")})`, "g");
  return text
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, hit: valid.includes(part) }));
}
```

- [ ] **Step 7: 写 `apps/web/src/App.tsx`**

```tsx
import { Route, Routes } from "react-router-dom";
import Detail from "./pages/Detail";
import Demo from "./pages/Demo";
import Workspace from "./pages/Workspace";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Workspace />} />
      <Route path="/s/:id" element={<Detail />} />
      <Route path="/demo" element={<Demo />} />
    </Routes>
  );
}
```

> `Detail` 与 `Demo` 在 Task 14 创建；本任务结束时页面还不能编译，先完成 Task 13 的 `Workspace` 和两个空的占位页面即可。为避免占位，这里直接在 Task 14 一并完成页面，Step 7 只写 `App.tsx`，在 Task 13/14 完成后再运行 `pnpm dev`。

- [ ] **Step 8: 运行高亮测试**

Run: `pnpm --filter @snaprevive/web test src/highlight.test.ts`
Expected: PASS，3 个测试通过。

- [ ] **Step 9: 提交**

```bash
git add apps/web
git commit -m "feat: 添加前端骨架、API 客户端与高亮工具"
```

---

## Task 13: 工作台页面

**Files:**
- Create: `apps/web/src/components/SearchBar.tsx`
- Create: `apps/web/src/components/FilterChips.tsx`
- Create: `apps/web/src/components/ShotCard.tsx`
- Create: `apps/web/src/components/ShotGrid.tsx`
- Create: `apps/web/src/components/UploadDropzone.tsx`
- Create: `apps/web/src/pages/Workspace.tsx`

- [ ] **Step 1: 写四个展示组件**

`SearchBar.tsx`：

```tsx
export function SearchBar(props: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit();
      }}
      className="flex gap-2"
    >
      <input
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder="上个月那张说周三交材料的截图"
        className="flex-1 rounded-xl border-2 border-emerald-400 bg-white px-4 py-3 text-base outline-none focus:border-emerald-500"
      />
      <button
        type="submit"
        disabled={props.busy}
        className="rounded-xl bg-emerald-500 px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {props.busy ? "搜索中" : "搜索"}
      </button>
    </form>
  );
}
```

`FilterChips.tsx`：

```tsx
import { DOC_TYPES } from "@snaprevive/shared";

export function FilterChips(props: { value: string; onChange: (value: string) => void }) {
  const options = ["全部", ...DOC_TYPES];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => props.onChange(option)}
          className={
            option === props.value
              ? "rounded-full border border-emerald-400 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
              : "rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-500"
          }
        >
          {option}
        </button>
      ))}
    </div>
  );
}
```

`ShotCard.tsx`：

```tsx
import type { Shot } from "@snaprevive/shared";
import { Link } from "react-router-dom";
import { api } from "../api";
import { splitByTerms } from "../highlight";

export function ShotCard(props: { shot: Shot; query?: string; reason?: string }) {
  const terms = props.query ? [props.query] : [];
  return (
    <Link
      to={`/s/${props.shot.id}${props.query ? `?q=${encodeURIComponent(props.query)}` : ""}`}
      className="block overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-emerald-400"
    >
      <div className="relative aspect-[4/3] bg-zinc-100">
        {props.shot.status === "done" ? (
          <img src={api.imageUrl(props.shot.id)} alt={props.shot.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            {props.shot.status === "failed" ? "识别失败" : "识别中…"}
          </div>
        )}
        {props.reason ? (
          <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-xs text-white">命中</span>
        ) : null}
      </div>
      <div className="space-y-1 p-3">
        <div className="truncate font-medium">
          {splitByTerms(props.shot.title || props.shot.filename, terms).map((segment, index) => (
            <span key={index} className={segment.hit ? "bg-emerald-100 text-emerald-800" : undefined}>
              {segment.text}
            </span>
          ))}
        </div>
        <div className="truncate text-xs text-zinc-500">
          {props.shot.docType} · {props.shot.contentTime ?? props.shot.capturedAt.slice(0, 10)}
        </div>
        {props.reason ? <div className="line-clamp-2 text-xs text-emerald-700">{props.reason}</div> : null}
        <div className="flex flex-wrap gap-1">
          {props.shot.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full border border-zinc-200 px-2 text-xs text-zinc-500">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
```

`ShotGrid.tsx`：

```tsx
import type { Shot } from "@snaprevive/shared";
import { ShotCard } from "./ShotCard";

export function ShotGrid(props: {
  shots: Shot[];
  query?: string;
  reasons?: Record<string, string>;
}) {
  if (props.shots.length === 0) {
    return <div className="py-16 text-center text-sm text-zinc-500">还没有截图，先上传几张试试</div>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {props.shots.map((shot) => (
        <ShotCard
          key={shot.id}
          shot={shot}
          query={props.query}
          reason={props.reasons?.[shot.id]}
        />
      ))}
    </div>
  );
}
```

`UploadDropzone.tsx`：

```tsx
import { useRef } from "react";

export function UploadDropzone(props: { onFiles: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        props.onFiles([...event.dataTransfer.files]);
      }}
      className="flex items-center justify-between rounded-xl border-2 border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-500"
    >
      <span>把截图拖到这里，或</span>
      <button
        onClick={() => inputRef.current?.click()}
        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white"
      >
        选择文件
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => props.onFiles([...(event.target.files ?? [])])}
      />
    </div>
  );
}
```

- [ ] **Step 2: 写 `apps/web/src/pages/Workspace.tsx`**

```tsx
import type { SearchResponse, Shot } from "@snaprevive/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { FilterChips } from "../components/FilterChips";
import { SearchBar } from "../components/SearchBar";
import { ShotGrid } from "../components/ShotGrid";
import { UploadDropzone } from "../components/UploadDropzone";

export default function Workspace() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("全部");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const data = await api.listShots();
    setShots(data.shots);
  }, []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (shots.some((shot) => shot.status === "pending" || shot.status === "processing")) {
        refresh().catch(() => undefined);
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [shots, refresh]);

  async function handleUpload(files: File[]) {
    if (files.length === 0) return;
    await api.upload(files);
    await refresh();
  }

  async function handleSearch() {
    if (!query.trim()) {
      setResult(null);
      return;
    }
    setBusy(true);
    try {
      setResult(await api.search(query.trim()));
    } finally {
      setBusy(false);
    }
  }

  const byId = useMemo(() => new Map(shots.map((shot) => [shot.id, shot])), [shots]);

  const visible = result
    ? result.results.map((hit) => byId.get(hit.id)).filter((shot): shot is Shot => Boolean(shot))
    : shots.filter((shot) => type === "全部" || shot.docType === type);

  const reasons = result
    ? Object.fromEntries(result.results.map((hit) => [hit.id, hit.reason]))
    : undefined;

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <header className="flex items-baseline justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <h1 className="text-lg font-semibold">SnapRevive</h1>
        </div>
        <span className="text-xs text-zinc-500">已复活 {shots.filter((shot) => shot.status === "done").length} 张</span>
      </header>

      <SearchBar value={query} onChange={setQuery} onSubmit={handleSearch} busy={busy} />

      {result ? (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            找到 {result.results.length} 条结果
            {result.degraded ? " · 已降级为本地排序" : ""}
          </span>
          <button
            onClick={() => setResult(null)}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1"
          >
            清除搜索
          </button>
        </div>
      ) : (
        <FilterChips value={type} onChange={setType} />
      )}

      <UploadDropzone onFiles={handleUpload} />

      <ShotGrid shots={visible} query={result ? query : undefined} reasons={reasons} />
    </div>
  );
}
```

- [ ] **Step 3: 类型检查**

Run: `pnpm --filter @snaprevive/web typecheck`
Expected: 此时会报 `Detail` 与 `Demo` 模块不存在，属预期；Task 14 完成后必须为 0 错误。

- [ ] **Step 4: 提交**

```bash
git add apps/web/src
git commit -m "feat: 添加工作台页面与上传搜索交互"
```

---

## Task 14: 详情页与演示页

**Files:**
- Create: `apps/web/src/pages/Detail.tsx`
- Create: `apps/web/src/pages/Demo.tsx`

- [ ] **Step 1: 写 `apps/web/src/pages/Detail.tsx`**

```tsx
import type { Shot } from "@snaprevive/shared";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { splitByTerms } from "../highlight";

export default function Detail() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const query = search.get("q") ?? "";
  const [shot, setShot] = useState<Shot | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    api.getShot(id).then(setShot).catch((err) => setError(String(err)));
  }, [id]);

  if (error) return <div className="p-6 text-sm text-red-600">{error}</div>;
  if (!shot) return <div className="p-6 text-sm text-zinc-500">加载中…</div>;

  const terms = query ? [query] : [];

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Link to="/" className="text-sm text-emerald-600">← 返回工作台</Link>

      <div className="grid gap-4 md:grid-cols-2">
        <img
          src={api.imageUrl(shot.id)}
          alt={shot.title}
          className="w-full rounded-xl border border-zinc-200 bg-white object-contain"
        />

        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
          <h1 className="text-base font-semibold">{shot.title}</h1>
          <p className="text-sm text-zinc-600">{shot.summary}</p>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-zinc-500">分类</dt><dd>{shot.docType}</dd>
            <dt className="text-zinc-500">内容时间</dt><dd>{shot.contentTime ?? "未识别"}</dd>
            <dt className="text-zinc-500">地点</dt><dd>{shot.location ?? "未识别"}</dd>
            <dt className="text-zinc-500">保存时间</dt><dd>{shot.capturedAt.slice(0, 10)}</dd>
          </dl>

          <div className="flex flex-wrap gap-1">
            {shot.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs text-zinc-500">
                {tag}
              </span>
            ))}
          </div>

          <div>
            <div className="mb-1 text-xs text-zinc-500">关键实体</div>
            <ul className="space-y-1 text-sm">
              {shot.entities.map((entity, index) => (
                <li key={index}>
                  <span className="text-zinc-400">{entity.type}</span> {entity.value}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-medium">截图全文</h2>
        <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-700">
          {splitByTerms(shot.ocrText, terms).map((segment, index) => (
            <span key={index} className={segment.hit ? "bg-emerald-100 text-emerald-800" : undefined}>
              {segment.text}
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 写 `apps/web/src/pages/Demo.tsx`**

```tsx
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { getSessionId } from "../session";

export default function Demo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const shareUrl = `${window.location.origin}/?session=${encodeURIComponent(getSessionId())}`;

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, shareUrl, { width: 180 }).catch(() => undefined);
    }
  }, [shareUrl]);

  async function run(action: "seed" | "reset") {
    setBusy(true);
    try {
      if (action === "reset") {
        await api.reset();
        setMessage("已清空当前空间");
      } else {
        const result = await api.seed();
        setMessage(`已灌入 ${result.seeded} 张，跳过 ${result.skipped} 张`);
      }
    } catch (error) {
      setMessage(String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-lg font-semibold">演示控制台</h1>

      <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="text-sm text-zinc-600">手机扫码进入同一空间</div>
        <canvas ref={canvasRef} />
        <div className="break-all text-xs text-zinc-400">{shareUrl}</div>
      </div>

      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={() => run("seed")}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          灌入预置数据
        </button>
        <button
          disabled={busy}
          onClick={() => run("reset")}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
        >
          清空当前空间
        </button>
      </div>

      {message ? <div className="text-sm text-zinc-600">{message}</div> : null}
    </div>
  );
}
```

> `api.seed` 在 Task 15 加入；本任务先写页面，Task 15 完成后一起做类型检查。

- [ ] **Step 3: 在 `apps/web/src/api.ts` 增加 seed 方法**

```ts
seed: () => request<{ seeded: number; skipped: number }>("/api/demo/seed", { method: "POST" }),
```

- [ ] **Step 4: 提交**

```bash
git add apps/web/src
git commit -m "feat: 添加详情页与演示控制台"
```

---

## Task 15: 预置数据脚本与灌入接口

**Files:**
- Create: `apps/server/scripts/prepare-seed.ts`
- Create: `apps/server/src/services/seedService.ts`
- Create: `apps/server/src/routes/seed.ts`
- Modify: `apps/server/src/app.ts`
- Modify: `apps/server/src/index.ts`
- Test: `apps/server/src/services/seedService.test.ts`

- [ ] **Step 1: 写 `apps/server/scripts/prepare-seed.ts`**

```ts
import "dotenv/config";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { analyzeImage } from "../src/lib/vision";
import { embedTexts } from "../src/lib/embedding";
import { paths } from "../src/paths";
import { shotText } from "../src/pipeline";

const imagesDir = join(paths.seedDir, "images");
const resultsDir = join(paths.seedDir, "results");

await mkdir(resultsDir, { recursive: true });
const files = (await readdir(imagesDir)).filter((file) =>
  [".png", ".jpg", ".jpeg", ".webp"].includes(extname(file).toLowerCase()),
);

let done = 0;
for (const file of files) {
  const key = basename(file, extname(file));
  const target = join(resultsDir, `${key}.json`);
  try {
    await readFile(target);
    console.log(`skip ${file}`);
    continue;
  } catch {
    // 不存在则继续生成
  }

  const buffer = await readFile(join(imagesDir, file));
  const mime = extname(file).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
  const vision = await analyzeImage(buffer.toString("base64"), mime);
  const [embedding] = await embedTexts([shotText(vision.fields)]);
  await writeFile(target, JSON.stringify({ fields: vision.fields, embedding, raw: vision.raw }, null, 2));
  done++;
  console.log(`done ${file}`);
}

console.log(`prepared ${done} / ${files.length}`);
```

- [ ] **Step 2: 写失败测试 `apps/server/src/services/seedService.test.ts`**

```ts
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createSeedService } from "./seedService";

describe("预置数据灌入", () => {
  it("空目录返回 0/0", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seed-"));
    await mkdir(join(dir, "images"));
    await mkdir(join(dir, "results"));

    const service = createSeedService({
      seedDir: dir,
      insertPending: vi.fn(),
      updateResult: vi.fn(),
    });
    expect(await service("s1")).toEqual({ seeded: 0, skipped: 0 });
  });

  it("有图片但没有结果文件时跳过", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seed-"));
    await mkdir(join(dir, "images"));
    await mkdir(join(dir, "results"));
    await writeFile(join(dir, "images", "a.png"), Buffer.from("x"));

    const service = createSeedService({
      seedDir: dir,
      insertPending: vi.fn(),
      updateResult: vi.fn(),
    });
    expect(await service("s1")).toEqual({ seeded: 0, skipped: 1 });
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `pnpm --filter @snaprevive/server test src/services/seedService.test.ts`
Expected: FAIL。

- [ ] **Step 4: 写实现 `apps/server/src/services/seedService.ts`**

```ts
import { readdir, readFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { computePhash } from "../lib/phash";
import type { ParsedShotFields } from "../lib/modelJson";

export interface SeedResult {
  fields: ParsedShotFields;
  embedding: number[];
  raw: unknown;
}

export interface SeedDeps {
  seedDir: string;
  insertPending: (input: {
    sessionId: string; filename: string; storagePath: string; mime: string;
    width: number; height: number; phash: string;
  }) => Promise<{ id: string }>;
  updateResult: (id: string, fields: ParsedShotFields, embedding: number[], raw: unknown) => Promise<void>;
}

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export function createSeedService(deps: SeedDeps) {
  return async function seed(sessionId: string): Promise<{ seeded: number; skipped: number }> {
    const imagesDir = join(deps.seedDir, "images");
    const resultsDir = join(deps.seedDir, "results");

    let files: string[] = [];
    try {
      files = await readdir(imagesDir);
    } catch {
      return { seeded: 0, skipped: 0 };
    }

    let seeded = 0;
    let skipped = 0;

    for (const file of files) {
      if (!IMAGE_EXT.has(extname(file).toLowerCase())) continue;
      const key = basename(file, extname(file));
      let result: SeedResult;
      try {
        result = JSON.parse(await readFile(join(resultsDir, `${key}.json`), "utf8")) as SeedResult;
      } catch {
        skipped++;
        continue;
      }

      const storagePath = join(imagesDir, file);
      const buffer = await readFile(storagePath);
      const metadata = await sharp(buffer).metadata();
      const phash = await computePhash(buffer);

      const shot = await deps.insertPending({
        sessionId,
        filename: file,
        storagePath,
        mime: extname(file).toLowerCase() === ".png" ? "image/png" : "image/jpeg",
        width: metadata.width ?? 0,
        height: metadata.height ?? 0,
        phash,
      });
      await deps.updateResult(shot.id, result.fields, result.embedding, result.raw);
      seeded++;
    }

    return { seeded, skipped };
  };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm --filter @snaprevive/server test src/services/seedService.test.ts`
Expected: PASS，2 个测试通过。

- [ ] **Step 6: 写路由并接入应用**

`apps/server/src/routes/seed.ts`：

```ts
import type { FastifyInstance } from "fastify";
import { sessionIdFrom } from "./session";

export function registerSeedRoutes(
  app: FastifyInstance,
  deps: { seed: (sessionId: string) => Promise<{ seeded: number; skipped: number }> },
): void {
  app.post("/api/demo/seed", async (request, reply) => {
    const sessionId = sessionIdFrom(request);
    if (!sessionId) return reply.code(400).send({ error: "缺少 session" });
    return deps.seed(sessionId);
  });
}
```

在 `apps/server/src/app.ts` 中：

```ts
import { registerSeedRoutes } from "./routes/seed";

export interface AppDeps {
  // ...保留原有字段
  seed: (sessionId: string) => Promise<{ seeded: number; skipped: number }>;
}

// buildApp 内、registerDemoRoutes 之后：
registerSeedRoutes(app, { seed: deps.seed });
```

在 `apps/server/src/index.ts` 中：

```ts
import { createSeedService } from "./services/seedService";

const seed = createSeedService({
  seedDir: env.seedDir,
  insertPending: repo.insertPendingShot,
  updateResult: repo.updateShotResult,
});

const app = buildApp({
  // ...原有字段
  seed,
});
```

同时更新 `apps/server/src/app.test.ts`：给两处 `buildApp({...})` 都补上
`seed: async () => ({ seeded: 0, skipped: 0 }),`，否则类型检查会报缺字段。

- [ ] **Step 7: 运行全部服务端测试与前端类型检查**

Run:
```powershell
pnpm --filter @snaprevive/server test
pnpm --filter @snaprevive/web typecheck
```
Expected: 服务端 PASS；前端 0 错误。

- [ ] **Step 8: 提交**

```bash
git add apps/server apps/web
git commit -m "feat: 添加预置数据脚本与灌入接口"
```

---

## Task 16: 构建、部署与彩排

**Files:**
- Create: `Dockerfile`
- Create: `docs/superpowers/plans/rehearsal-checklist.md`
- Modify: `package.json`（新增 `start:prod`）

- [ ] **Step 1: 本地联调**

Run:
```powershell
pnpm dev
```
Expected: 前端 `http://localhost:5173` 可打开；上传图片后卡片从「识别中」变为「已复活」；搜索能返回结果与解释。

- [ ] **Step 2: 生产构建与单进程验证**

Run:
```powershell
pnpm build
$env:SERVE_STATIC="1"; pnpm start
```
Expected: 访问 `http://localhost:3000` 能打开工作台，`/api/health` 返回 `{"ok":true}`。

- [ ] **Step 3: 写 `Dockerfile`**

```dockerfile
FROM node:22-slim
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
ENV SERVE_STATIC=1
ENV PORT=3000
EXPOSE 3000

CMD ["pnpm", "start"]
```

- [ ] **Step 4: 写彩排清单 `docs/superpowers/plans/rehearsal-checklist.md`**

```markdown
# 演示彩排清单

## 数据
- [ ] `data/seed/images` 至少 80 张，覆盖 8 种 doc_type
- [ ] `data/seed/results` 与图片一一对应，且已全部离线生成
- [ ] 打开 `/demo` 灌入预置数据，确认卡片墙满屏

## 链路
- [ ] 现场拖入 3 张新图，30 秒内变为已复活
- [ ] 输入“上个月那张说周三交材料的截图”，首条命中且解释合理
- [ ] 输入“那个很贵的酒店订单”，首条命中
- [ ] 输入“顺丰快递单号”，能返回订单截图

## 降级
- [ ] 断网后搜索仍可用（预置结果模式）
- [ ] 单张失败卡片可重试，不阻塞其他
- [ ] 重复上传提示已合并

## 访问
- [ ] 手机扫码进入同一 session
- [ ] 手机上传后桌面端 2 秒内出现新卡片
- [ ] 公网地址在 4G 网络下可打开

## 兜底
- [ ] 录屏备份一份完整主链路
- [ ] 预置数据备份到本地第二份
```

- [ ] **Step 5: 提交**

```bash
git add Dockerfile docs/superpowers/plans/rehearsal-checklist.md package.json
git commit -m "chore: 添加构建部署与彩排清单"
```

---

## 自检

### 1. 规格覆盖

| 规格章节 | 对应任务 |
|---|---|
| 批量上传、状态可视化 | Task 11、Task 13 |
| 结构化字段与模型契约 | Task 5、Task 6、Task 8 |
| 两个时间并存 | Task 2、Task 8、Task 10 |
| 固定 8 类 + 自由标签 | Task 2、Task 5 |
| 三层检索与解释 | Task 7、Task 10、Task 11 |
| 高亮保底 | Task 10、Task 12、Task 14 |
| 去重 | Task 4、Task 8、Task 11 |
| 详情页 | Task 14 |
| 匿名空间与扫码 | Task 12、Task 14 |
| 预置数据与重置 | Task 11、Task 15 |
| 降级与预置结果模式 | Task 11（preset 注入） |
| 公网部署 | Task 16 |

### 2. 占位符检查

已逐条检查：没有 TBD / TODO / “稍后实现”。所有代码步骤都给出了可粘贴的完整实现。唯一由用户提供的值是 `.env` 中的密码与 API Key，属环境配置而非计划缺漏。

### 3. 类型一致性

- `Shot` 使用 camelCase，数据库为 snake_case，只在 `repo/shots.ts` 内做映射。
- `ParsedShotFields` 在 Task 5 定义，Task 6、8、9、15 复用同一命名。
- `IndexedShot` 定义在 `lib/types.ts`，Task 8、10、11 统一引用。
- `SearchResponse.mode` 使用 `hybrid | lexical | preset`，与规格一致。
- `createSearchService` 的 `rerank` 依赖只要求候选的子集字段，`rerank()` 的完整签名可直接传入（结构类型兼容）。

### 4. 已知取舍

- 生产环境直接用 `tsx` 运行 TypeScript，不做服务端编译，减少构建步骤；对 demo 足够。
- 预置结果模式通过 `SearchDeps.preset` 注入，默认不启用；赛前把缓存结果接到该注入点即可。
- 图片接口用 `?session=` 传递空间 ID，因为 `<img>` 无法带自定义请求头；session 是随机 UUID，不承担鉴权职责。

---

## 执行方式

计划已保存到 `docs/superpowers/plans/2026-11-30-snaprevive-implementation.md`。

两种执行方式：

1. **逐任务委派（推荐）**：每完成一个任务就开一个子代理执行并复核，任务之间由我审查，适合这种长链路。
2. **本会话内联执行**：我在当前会话按任务顺序批量推进，每完成一个阶段停下来给你确认。

选哪种？


