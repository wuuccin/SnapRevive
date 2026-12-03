# 截图卡片操作功能（删除 / 收藏 / 编辑 / 复制 / 自定义收藏夹）实施计划

## 仓库调研结论

### 当前数据层（`apps/server/src/schema.sql`）
- `shots` 表**已有** `title text`、`tags jsonb` 字段 → 编辑标题/标签后端只需新增 UPDATE，无需加列。
- `shots` 表**没有** `is_favorited`、`folder_id` → 需要 migration 加列。
- 迁移脚本 [migrate.ts](file:///d:/workspace/Hackathon/SnapRevive/apps/server/scripts/migrate.ts) 直接读 `schema.sql` 全量执行；`schema.sql` 已用 `CREATE TABLE IF NOT EXISTS`，加列需用 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`（PG 支持，幂等）。

### 当前后端
- [repo/shots.ts](file:///d:/workspace/Hackathon/SnapRevive/apps/server/src/repo/shots.ts)：只有 `deleteSession`（删整会话），**没有** `deleteShot` 单张、`updateShot` 部分更新、收藏/收藏夹相关函数。
- [routes/shots.ts](file:///d:/workspace/Hackathon/SnapRevive/apps/server/src/routes/shots.ts)：只有 3 个 GET（list / get / image），**没有** DELETE / PATCH。
- [app.ts](file:///d:/workspace/Hackathon/SnapRevive/apps/server/src/app.ts)：路由注册集中，加新 route 文件后在此 register 即可。
- 图片文件存在 `data/uploads/<uuid>.png`，`storage_path` 一对一对应一条 shot；重复图只 `dup_count++` 不新增文件 → 删 shot 时可安全删磁盘文件（需 try/catch 防文件缺失崩）。

### 当前前端
- [api.ts](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/api.ts)：只有 list / upload / search / get / imageUrl / reset / seed，**没有** delete / update / favorite / folder 方法。
- [ShotCard.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/ShotCard.tsx)：整个卡片是 `<Link>` 跳转详情，**没有任何操作入口**；`featured` 是"最佳匹配"高亮，与收藏无关。
- [Workspace.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/pages/Workspace.tsx)：用 `refresh()` 拉列表，`shots` 状态简单；侧栏有 QuickQueries / StatsBar / CategoryBars / TagCloud / RecentActivity，无收藏夹区块。
- 现有魔法主题 CSS 类（`.panel` `.btn-primary` `.btn-ghost` `.chip` `gold-text` `crystal-card` 等）可直接复用做弹窗和菜单。

### 共享类型（`packages/shared/src/index.ts`）
- `Shot` 接口需加 `isFavorited: boolean`、`folderId: string | null`。
- 新增 `Folder` 接口。

---

## 确认项（批准时请确认）

1. **自定义收藏夹范围**：采用完整方案 —— 新建 `folders` 表（多收藏夹，可创建/重命名/删除，截图可移入），同时 `shots` 加 `is_favorited` 做快速星标收藏。即「星标收藏」+「多收藏夹」两套并存。是否同意？还是只做单收藏夹（只加 `is_favorited`）？
2. **删除是否同时删磁盘图片**：是（推荐，避免垃圾堆积）。重复图的 `dup_count` 处理：删最后一张才删文件，否则只 `dup_count--`。是否同意？
3. **scope**：4 个功能 + 收藏夹全部本次做完，还是先做删除+复制（低难度），收藏+编辑+收藏夹下一轮？

---

## 改动文件清单

### 数据库 & 共享类型
- `apps/server/src/schema.sql`：`shots` 加 `is_favorited boolean NOT NULL DEFAULT false`、`folder_id uuid`；新建 `folders` 表 + 索引；`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 幂等。
- `packages/shared/src/index.ts`：`Shot` 加 `isFavorited` / `folderId`；新增 `Folder` 接口。

### 后端 repo（`apps/server/src/repo/shots.ts` + 新 `folders.ts`）
- 新增 `deleteShot(id, sessionId)`：删 DB 行 + 删磁盘文件（dup_count 逻辑）。
- 新增 `updateShot(id, sessionId, patch)`：更新 title / tags / docType / is_favorited / folder_id 中的任意字段。
- 新增 `setFavorite(id, sessionId, bool)`。
- 新建 `repo/folders.ts`：`listFolders` / `createFolder` / `renameFolder` / `deleteFolder`（删收藏夹时其内截图 `folder_id` 置空，不删截图）。
- `toShot` 映射加 `isFavorited` / `folderId`。

### 后端 routes
- 修改 `routes/shots.ts`：加 `DELETE /api/shots/:id`、`PATCH /api/shots/:id`（body: 可选 title/tags/docType/isFavorited/folderId）。
- 新建 `routes/folders.ts`：`GET /api/folders`、`POST /api/folders`、`PATCH /api/folders/:id`、`DELETE /api/folders/:id`。
- `app.ts`：register 新 routes。

### 前端 api（`apps/web/src/api.ts`）
- 加 `deleteShot` / `updateShot` / `setFavorite` / `listFolders` / `createFolder` / `renameFolder` / `deleteFolder` / `moveToFolder`。
- 加 `copyImage(id)`：fetch 图片 blob → `navigator.clipboard.write([new ClipboardItem(...)])`。

### 前端新组件
- `components/ShotCardMenu.tsx`：卡片 hover 时右上角 ⋮ 按钮，下拉菜单（收藏/取消、编辑、移入收藏夹→子菜单、复制图片、删除）。
- `components/ConfirmDialog.tsx`：魔法主题确认弹窗（删除用，二次确认）。
- `components/EditShotDialog.tsx`：编辑标题（input）+ 标签（chip 列表，可增删）+ 文档类型（select）。
- `components/FolderSidebar.tsx`：侧栏收藏夹区块（列表 + 创建按钮 + 重命名/删除 + 点击筛选）。

### 前端改动
- `ShotCard.tsx`：右上角挂 `ShotCardMenu`（`e.stopPropagation` 防触发卡片 Link 跳转）；收藏星标角标。
- `Workspace.tsx`：侧栏加 `FolderSidebar`；加 `folderFilter` 状态；`visible` 计算叠加收藏夹筛选；操作后局部更新 state（乐观更新 + refresh 兜底）。
- `Detail.tsx`：详情页也加操作菜单（删除/编辑/收藏/复制）。

### 测试
- `apps/server/src/app.test.ts`：加 DELETE / PATCH / 收藏夹 CRUD 的回归测试（用 TEST_DATABASE_URL，跑前 migrate）。
- 前端 `tsc --noEmit` + `vite build` 必过。

---

## 实施步骤（按依赖排序）

1. **DB + 类型**：改 `schema.sql` + `shared/index.ts` → 跑 migrate（`apps/server/node_modules/.bin/tsx.cmd scripts/migrate.ts`，根目录 cwd）→ 确认列/表存在。
2. **后端 repo**：`shots.ts` 加 delete/update/favorite；新建 `folders.ts`。
3. **后端 routes**：改 `shots.ts` 加 DELETE/PATCH；新建 `folders.ts`；`app.ts` 注册。
4. **后端测试**：`app.test.ts` 加用例 → `pnpm --filter @snaprevive/server test` 全绿。
5. **前端 api**：`api.ts` 加全部方法。
6. **前端基础组件**：`ConfirmDialog` → `EditShotDialog` → `FolderSidebar` → `ShotCardMenu`。
7. **前端集成**：`ShotCard` 挂菜单 + 星标；`Workspace` 加筛选 + 乐观更新；`Detail` 加菜单。
8. **验证**：`tsc --noEmit` + `vite build`；浏览器实测 4 个功能 + 收藏夹全链路；确认无白屏、无回归。

---

## 依赖与注意事项
- 所有新接口都走 `x-session-id` 头鉴权（与现有一致），防越权删别人数据。
- 删除/编辑操作前端做**乐观更新**（先改本地 state，失败回滚 + toast），避免每次都全量 refresh 导致动画重置。
- `navigator.clipboard` 仅在 `localhost` 或 `https` 可用 —— 当前 dev 是 localhost，OK；生产需 https。
- 收藏夹删除时截图不删，只 `folder_id = NULL`，避免误删。
- `schema.sql` 迁移幂等：`ADD COLUMN IF NOT EXISTS` + `CREATE TABLE IF NOT EXISTS`，重复跑 migrate 不报错。

## 验证
- 后端测试全绿（含新用例）。
- 前端 `tsc --noEmit` 0 错误 + `vite build` 通过。
- 浏览器 `?session=preview-demo` 实测：删除单张（列表消失）、收藏星标（侧栏筛选）、编辑标题（列表+详情同步）、复制图片（剪贴板有图）、创建/重命名/删除收藏夹、移入收藏夹。
- 确认 `?session=preview-demo` 种子数据不受影响（收藏夹为空、未收藏为默认）。

## 风险
- **迁移加列影响存量数据**：`is_favorited DEFAULT false`、`folder_id NULL` 对存量行安全，无数据丢失风险。
- **删磁盘文件误删**：仅当 `dup_count <= 1` 时删文件；try/catch 兜底文件不存在。
- **乐观更新与轮询冲突**：Workspace 有 1.5s 轮询 refresh，操作后立即 refresh 一次覆盖，避免轮询拉回旧态。
