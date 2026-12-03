# 左侧栏导航化 + 多视图重构 · 实施计划

## 一、目标概述

把 SnapRevive 工作台从「左侧信息堆叠 + 单页网格」重构为「左侧导航 + 多视图」：

- 左侧栏顶部放**水晶球贴纸**（替换原「试试这样问」）。
- 左侧栏提供 4 个可点击进入的入口：**截图总览 / 截图分类 / 收藏夹 / 待办**。
- **待办**页部分展示「近期活动」（复用 RecentActivity）。
- **主页**收敛为「添加相片（上传）+ 搜索框」，搜索时在主页内联展示结果。
- 水晶球用纯内联 SVG 实现，**不需要外部素材**（用户已确认）。

## 二、当前状态分析（已落地 / 待补）

### 已创建且内容符合预期（无需重写）

| 文件 | 作用 |
| --- | --- |
| [library.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/library.tsx) | `LibraryProvider` + `useLibrary()`：全站共享 shots / folders，含 1.5s 轮询（仅解析中时刷新）。 |
| [CrystalBall.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/CrystalBall.tsx) | 内联 SVG 水晶球（球体/星云/底座/外发光），无外部资源。 |
| [SideNav.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/SideNav.tsx) | 顶部水晶球（点击回 `/`，桌面端显示）+ 四个 `NavLink` 入口及右侧计数；移动端仅横向导航条。 |
| [AppShell.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/AppShell.tsx) | Header（品牌/已唤醒数/演示/清空）+ 左 `SideNav` + 右 `Outlet`；内部调用 `useLibrary`。 |
| [LibraryGrid.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/LibraryGrid.tsx) | 截图网格 + 收藏/编辑/移入收藏夹/复制/删除全部交互与弹窗，供各视图复用。 |
| [Workspace.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/pages/Workspace.tsx) | 已重写为主页：水晶球 Hero + `SearchBar` + `UploadDropzone`，搜索时内联 `LibraryGrid`。 |
| [Overview.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/pages/Overview.tsx) | 已存在：标题 + `StatsBar` + `FilterChips` + `LibraryGrid`。 |

### 待补 / 待修（本计划范围）

1. **[App.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/App.tsx)** 仍是旧路由（仅 `/`、`/s/:id`、`/demo`），且**未注入 `LibraryProvider`、未使用 `AppShell`**。当前主页会因 `useLibrary()` 找不到 Provider 而报错，必须修。
2. 缺少 **Categories / Folders / Todo** 三个页面文件。
3. `QuickQueries.tsx` 不再被引用（保留文件，不做删除，避免无谓改动）。

## 三、改动方案

### 1. 更新 `apps/web/src/App.tsx`（路由 + Provider 注入）

用无路径布局路由承载 `LibraryProvider + AppShell`，子路由渲染到 `Outlet`；详情页 / 演示页保持独立全屏（它们不依赖 Provider）。

```tsx
import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { LibraryProvider } from "./library";
import Categories from "./pages/Categories";
import Detail from "./pages/Detail";
import Demo from "./pages/Demo";
import Folders from "./pages/Folders";
import Overview from "./pages/Overview";
import Todo from "./pages/Todo";
import Workspace from "./pages/Workspace";

export default function App() {
  return (
    <Routes>
      <Route element={<LibraryProvider><AppShell /></LibraryProvider>}>
        <Route path="/" element={<Workspace />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/folders" element={<Folders />} />
        <Route path="/todo" element={<Todo />} />
      </Route>
      <Route path="/s/:id" element={<Detail />} />
      <Route path="/demo" element={<Demo />} />
    </Routes>
  );
}
```

> 关键：`LibraryProvider` 必须在 `AppShell` 外层，因为 `AppShell` 和 `SideNav` 内部都调用 `useLibrary()`。

### 2. 新建 `apps/web/src/pages/Categories.tsx`

分类页：左「分类分布」+ 右「热门标签」，下方按选中类型 / 标签筛选后的网格。

```tsx
import { useState } from "react";
import { CategoryBars } from "../components/CategoryBars";
import { LibraryGrid } from "../components/LibraryGrid";
import { TagCloud } from "../components/TagCloud";
import { useLibrary } from "../library";

export default function Categories() {
  const { shots } = useLibrary();
  const [type, setType] = useState("全部");
  const [tag, setTag] = useState<string | null>(null);

  const visible = shots.filter(
    (shot) => (type === "全部" || shot.docType === type) && (!tag || shot.tags.includes(tag)),
  );

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">截图分类</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="panel p-4">
          <CategoryBars shots={shots} value={type} onChange={setType} />
        </div>
        <div className="panel p-4">
          <TagCloud shots={shots} onPick={(t) => setTag(tag === t ? null : t)} />
        </div>
      </div>
      {tag ? (
        <button className="chip" onClick={() => setTag(null)}>
          标签 #{tag} ✕
        </button>
      ) : null}
      <LibraryGrid shots={visible} />
    </div>
  );
}
```

- 复用 `CategoryBars({shots,value,onChange})`、`TagCloud({shots,onPick})` 现有签名，不改组件。
- 标签筛选本地处理，不触发后端搜索。

### 3. 新建 `apps/web/src/pages/Folders.tsx`

收藏夹页：左 `FolderSidebar`（⭐收藏 / 📁未分类 / 收藏夹 CRUD），右侧按选择筛选的网格。

```tsx
import type { Shot } from "@snaprevive/shared";
import { useMemo, useState } from "react";
import { FolderSidebar } from "../components/FolderSidebar";
import { LibraryGrid } from "../components/LibraryGrid";
import { useLibrary } from "../library";

export default function Folders() {
  const { shots, folders, refresh } = useLibrary();
  const [selected, setSelected] = useState<string | null>(null);

  const inFolder = (shot: Shot) => {
    if (!selected) return true;
    if (selected === "favorites") return shot.isFavorited;
    if (selected === "unfiled") return shot.folderId == null;
    return shot.folderId === selected;
  };

  const visible = shots.filter(inFolder);

  const counts = useMemo(() => {
    const byFolder: Record<string, number> = {};
    let favorites = 0;
    let unfiled = 0;
    for (const shot of shots) {
      if (shot.isFavorited) favorites++;
      if (shot.folderId == null) unfiled++;
      else byFolder[shot.folderId] = (byFolder[shot.folderId] ?? 0) + 1;
    }
    return { favorites, unfiled, byFolder };
  }, [shots]);

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">收藏夹</h1>
      <div className="grid gap-3 md:grid-cols-[260px_minmax(0,1fr)]">
        <FolderSidebar
          folders={folders}
          selected={selected}
          onSelect={setSelected}
          counts={counts}
          onChanged={refresh}
        />
        <LibraryGrid shots={visible} />
      </div>
    </div>
  );
}
```

- `FolderSidebar` 的 props 已固定为 `{folders, selected, onSelect, counts, onChanged}`（见 [FolderSidebar.tsx](file:///d:/workspace/Hackathon/SnapRevive/apps/web/src/components/FolderSidebar.tsx)）。
- 收藏夹增删改内部已调用 `api` 并回调 `onChanged`（= refresh）。

### 4. 新建 `apps/web/src/pages/Todo.tsx`

待办页：解析中 / 失败两组清单 + 「最近唤醒」时间线（部分近期活动）。

```tsx
import { Link } from "react-router-dom";
import { RecentActivity } from "../components/RecentActivity";
import { useLibrary } from "../library";

export default function Todo() {
  const { shots } = useLibrary();
  const processing = shots.filter((s) => s.status === "pending" || s.status === "processing");
  const failed = shots.filter((s) => s.status === "failed");

  return (
    <div className="space-y-3">
      <h1 className="label-cn-display text-2xl gold-text">待办</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="panel p-4">
          <h2 className="label-cn-display mb-2 text-lg text-ink">解析中（{processing.length}）</h2>
          {processing.length === 0 ? (
            <p className="text-sm text-violet-400/70">没有正在解析的截图</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {processing.map((shot) => (
                <li key={shot.id} className="flex items-center gap-2 truncate text-ink">
                  <span className="h-1.5 w-1.5 animate-twinkle rounded-full bg-violet-400" />
                  {shot.title || shot.filename}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel p-4">
          <h2 className="label-cn-display mb-2 text-lg text-ink">需要处理（{failed.length}）</h2>
          {failed.length === 0 ? (
            <p className="text-sm text-violet-400/70">没有失败的截图</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {failed.map((shot) => (
                <li key={shot.id} className="flex items-center gap-2 truncate text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                  {shot.title || shot.filename}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="panel p-4">
        <RecentActivity shots={shots} />
      </div>
      <div className="text-sm text-violet-400/80">
        浏览全部？去{" "}
        <Link to="/overview" className="text-amber-300 hover:text-amber-200">
          截图总览 →
        </Link>
      </div>
    </div>
  );
}
```

## 四、假设与决策

1. **导航实现方式**：采用 react-router 独立路由（`/overview`、`/categories`、`/folders`、`/todo`），而非单页内切换。理由：符合「点击进入的新界面」，支持 URL 直达与浏览器前进后退。
2. **数据共享**：用 `LibraryProvider` 在布局层统一拉取 shots/folders，切换页面不重复请求；轮询逻辑保留。
3. **主页内容**：仅 Hero 水晶球 + 搜索 + 上传；搜索时在主页内联结果，未搜索时给出「去截图总览」入口。不在此页常驻网格（遵循「主页就是添加相片和搜索框」）。
4. **待办数据来源**：不新增后端，基于 `status`（pending/processing/failed）+ `RecentActivity` 组装。
5. **水晶球**：纯内联 SVG，零外部素材、零版权风险；后续如需替换真实图片，仅改 `CrystalBall.tsx` 一处。
6. **移动端**：水晶球贴纸 `hidden md:flex`，移动端只显示横向导航条；`AppShell` 中 aside 在前、main 在后，移动端导航在内容上方。
7. **QuickQueries**：不再引用，但保留文件（无其他依赖，删除与否不影响构建）。
8. **不动后端**：本次纯前端布局/路由重构，复用已有 `/api/shots`、`/api/folders`、`/api/search` 等接口。

## 五、验证步骤

1. 类型检查：在 `apps/web` 下执行 `.\node_modules\.bin\tsc.cmd --noEmit`，应为 0 错误。
2. 生产构建：`.\node_modules\.bin\vite.cmd build`，应成功。
3. 浏览器实测（`http://localhost:5173/?session=preview-demo`）：
   - 首页无白屏；左侧栏顶部为水晶球，四个入口可见且各有计数；主页仅搜索 + 上传。
   - 点击「截图总览」→ 统计卡 + 分类筛选 + 网格；点「截图分类」→ 分类分布 + 热门标签 + 网格；点「收藏夹」→ 收藏夹面板可增删改 + 网格；点「待办」→ 解析中/失败 + 最近唤醒。
   - 当前路由对应导航项高亮。
   - 网格卡片操作（收藏/编辑/移入收藏夹/复制/删除）在本轮仍可用。
   - 从详情页返回首页正常，无控制台报错。
4. `?session=preview-demo` 种子数据不受破坏（本轮不改数据层）。
