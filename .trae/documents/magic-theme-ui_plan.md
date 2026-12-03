# SnapRevive 魔法主题 UI 改造计划

## 视觉三要素（来自 frontend-skill）

**Visual Thesis**：暗夜魔法图书馆，一句话唤醒沉睡的记忆水晶。深紫夜空为底，紫水晶光晕 + 星光金点缀，玻璃质感卡片漂浮在粒子星海中。

**Interaction Thesis**：
1. 搜索框 focus → 施法阵外环脉冲发光（`box-shadow` 两层紫 + 一层金渐变扩散）
2. 卡片 hover → 紫色光晕从中心向外径向扩散 + 卡片微微上浮（现有 `-translate-y-1` 基础上叠加 `shadow-[0_0_40px_-5px_rgba(168,85,247,0.5)]`）
3. 命中高亮 → 金粉渐变背景而非之前的琥珀色底

**Content Plan**：Hero（标题 + 施法阵搜索框）→ 记忆水晶网格（卡片瀑布）→ 底部统计符文条。

---

## Repository Research

### 当前状态
- **配色 token**（tailwind.config.js）：`paper #faf6ef` / `ink` / `moss` 绿系 / `clay` 琥珀系 / `glow #f6e3bf` —— 全套要推翻
- **CSS 变量**（index.css）：`:root` 里 9 个 `--xxx` 变量 + `.panel/.chip/.btn-primary/.btn-ghost/.label-serif` 原生组件类 —— 整体重写
- **颜色引用分布**（tailwind utility class + 硬编码色值）：
  - components/ 10 文件：226 处（ShotCard 54、EmptyState 32、TagCloud 23、UploadDropzone 22、RecentActivity 19、SearchBar 18、CategoryBars 17、QuickQueries 15、FilterChips 13、StatsBar 13）
  - pages/ 3 文件：122 处（Detail 68、Workspace 31、Demo 23）
  - 共计 **13 个 tsx 文件、348 处**
- **已知坑**：`@apply` + 自定义 token 在 `@layer components` 内会编译失败导致白屏。组件类一律用原生 CSS + CSS 变量。

### 不变量（绝不改）
- 后端路由、API、数据流、数据库 schema
- 前端路由（`/`、`/s/:id`、`/demo`）和 state 管理逻辑
- `api.ts`、`session.ts`、`highlight.ts`、`App.tsx`、`main.tsx` 的业务逻辑
- `.env` 密钥

---

## 新配色方案（确认项）

### 深色底 + 紫水晶魔法风（默认方案）

| Token | 值 | 用途 |
|-------|-----|------|
| `--night` | `#0a0617` | 页面底色（深紫夜空） |
| `--night-2` | `#130c24` | 卡片/面板底（稍亮的深紫） |
| `--violet-50` | `#f5f0ff` | 最浅紫（极淡背景） |
| `--violet-200` | `#ddd6fe` | 次要文字 |
| `--violet-400` | `#a78bfa` | 辅助色、placeholder、icon |
| `--violet-500` | `#8b5cf6` | 中紫（边框、hover 态） |
| `--violet-600` | `#7c3aed` | 主紫（按钮、active） |
| `--violet-700` | `#6d28d9` | 深紫（按压态） |
| `--amber-300` | `#fcd34d` | 星光金（CTA 文字、命中高亮） |
| `--amber-400` | `#fbbf24` | 星光金（主要） |
| `--amber-500` | `#f59e0b` | 星光金（深） |
| `--crystal` | `rgba(168,85,247,0.15)` | 玻璃面板底色 |
| `--crystal-border` | `rgba(168,85,247,0.25)` | 玻璃面板边框 |
| `--ink` | `#ede9fe` | 主文字（浅紫白） |
| `--ink-soft` | `#a78bfa` | 次要文字 |
| `--danger` | `#f87171` | 失败红色 |
| `--success` | `#34d399` | 成功绿色 |

> **确认项 ①**：接受深色底 + 紫水晶魔法风？还是偏好浅色魔法风（米白底 + 淡紫 + 金边）？

---

## 魔法配件清单（确认项）

| # | 配件 | 实现方式 | 影响文件 |
|---|------|----------|----------|
| A | **星空粒子背景** | CSS 多层 `radial-gradient` + `::before` 伪元素星点（10-20 个随机位置的小白点，`animation: twinkle 3s ease-in-out infinite`） | index.css body |
| B | **施法阵搜索框** | 外环紫色光晕（`box-shadow` 两层 violet 外发光）+ focus 时外环扩散动画（`transition: box-shadow 0.4s`）+ 中心搜索图标换成水晶球 | SearchBar.tsx + index.css |
| C | **水晶卡片 hover 光晕** | `group-hover` 时 `shadow-[0_0_40px_-5px_rgba(168,85,247,0.5)]` + 轻微 scale 1.02 | ShotCard.tsx |
| D | **魔法阵 Loading** | 当前 `animate-spin border-t-moss-500` → 换成紫色双层旋转环（外环 violet-500 顺时针，内环 violet-400 逆时针，`animation-duration` 不同产生魔法阵感） | ShotCard.tsx + index.css keyframes |
| E | **金粉命中高亮** | 当前 `bg-glow text-clay-700` → 换成线性渐变 `linear-gradient(90deg, rgba(251,191,36,0.25), rgba(251,191,36,0.4))` + 文字 `text-amber-300` | ShotCard.tsx + SearchBar.tsx 高亮处 |
| F | **星光金 CTA 按钮** | `.btn-primary` 从 clay 琥珀 → 金色渐变 `linear-gradient(135deg, #fbbf24, #f59e0b)` 带紫色文字 `text-violet-950` + hover 时金粉脉冲 | index.css |
| G | **玻璃面板** | `.panel` 从纯白 → `backdrop-blur-md background: rgba(19,12,36,0.7) border: 1px solid rgba(168,85,247,0.25)` | index.css |
| H | **自定义滚动条** | 紫色渐变 thumb + sparkle 细节 | index.css |
| I | **符文装饰图标** | Tag、统计数字、"命中"标记换成 ✨🌟🔮 等 emoji 或纯 SVG 星芒路径 | 各组件 |

> **确认项 ②**：以上 A-I 全部要？还是增减？（建议全部，因为单项开发量都很小，凑一起才有魔法氛围感）

---

## Files and Modules

### 第 1 层：设计 token（依赖零）
| 文件 | 改动 |
|------|------|
| `apps/web/tailwind.config.js` | 替换 colors 全套为紫+金；新增 fontFamily（换魔法感字体：`Cinzel` 作 display + `Noto Serif SC` body）；替换 boxShadow（魔法光晕）；替换 keyframes（施法阵脉冲、星点闪烁、魔法阵双层旋转） |

### 第 2 层：基础样式（依赖 token）
| 文件 | 改动 |
|------|------|
| `apps/web/src/index.css` | `:root` 换全套魔法 CSS 变量；`@layer base` body 加星空背景 + 粒子；`::selection` 金粉；滚动条紫色；`@layer components` 全部 5 个组件类（.panel/.chip/.btn-primary/.btn-ghost/.label-serif）重写为魔法风；新增 `.crystal-glow` / `.spell-ring` / `.magic-spinner` 组件类 |

### 第 3 层：组件翻转（依赖 token + 基础样式）
| 文件 | 改动 | 硬编码数 |
|------|------|----------|
| `components/ShotCard.tsx` | className 里的 `paper/ink/moss/clay/glow/line` → violet/night/amber 系；加水晶 hover 光晕；魔法 loading；金粉高亮 | 54 |
| `components/EmptyState.tsx` | 翻配色 + 加星光装饰 | 32 |
| `components/TagCloud.tsx` | 翻配色 | 23 |
| `components/UploadDropzone.tsx` | 翻配色 + 上传图标换魔法卷轴 | 22 |
| `components/RecentActivity.tsx` | 翻配色 | 19 |
| `components/SearchBar.tsx` | 施法阵外环 focus 态 + 水晶球搜索图标 + 按钮换金色渐变 | 18 |
| `components/CategoryBars.tsx` | 翻配色 | 17 |
| `components/QuickQueries.tsx` | 翻配色 + query 按钮换符文样式 | 15 |
| `components/FilterChips.tsx` | 翻配色 | 13 |
| `components/StatsBar.tsx` | 翻配色 + 数字加星光效果 | 13 |

### 第 4 层：页面级翻转（依赖组件已改好）
| 文件 | 改动 | 硬编码数 |
|------|------|----------|
| `pages/Detail.tsx` | 翻配色 + 详情页加大施法阵装饰 | 68 |
| `pages/Workspace.tsx` | 翻配色 + 侧栏玻璃化 | 31 |
| `pages/Demo.tsx` | 翻配色 | 23 |

---

## Implementation Steps（依赖顺序）

1. **tailwind.config.js 换 token**：把 paper/ink/moss/clay/glow 换成 violet 系 + night + amber 金；加 Cinzel 字体；换阴影和 keyframes
2. **index.css 重写**：`:root` 新变量 → body 星空 + 粒子 → selection + scrollbar → 5 个原生组件类 → 新增魔法组件类（crystal-glow / spell-ring / magic-spinner）
3. **10 个 components 文件逐个翻配色**：用全局替换思路（搜索旧 token → 换对应新 token），同时嵌入魔法配件（施法阵、水晶光晕、魔法 loading、金粉高亮）
4. **3 个 pages 文件逐个翻配色**：最后改 Detail.tsx（最多引用，68 处），确保侧栏、主区、详情页风格统一
5. **验证 + 微调**：`tsc --noEmit` + `vite build`；浏览器打开 `?session=preview-demo` 截图确认

---

## Dependencies and Considerations

- **字体**：Cinzel 是 Google Fonts，需在 index.html `<head>` 加 `<link>` 引入，或用 `@import` 在 index.css 顶部
- **Tailwind JIT**：换 token 后所有旧 utility class（`border-clay-400` 等）自动失效 → 编译无报错但样式丢失 → 必须同步替换所有 className
- **`@apply` 禁令**：index.css 里继续只用原生 CSS 声明 + CSS 变量，不碰 `@apply`
- **功能不动**：所有 onClick/onSubmit/state 逻辑零改动，只动 className 和少量 SVG path（图标替换）

---

## Validation

1. `cd apps/web && npx tsc --noEmit` → 0 错误
2. `cd apps/web && npx vite build` → 构建成功，无 warning
3. `Invoke-WebRequest http://localhost:5173/src/index.css -UseBasicParsing` → 200 OK（防白屏）
4. 浏览器打开 `http://localhost:5173/?session=preview-demo` → 视口截图确认渲染完整、无空白、紫色主调清晰、魔法配件可见
5. 链路验证：上传一张图 → 确认不报错（功能不变）；搜索"上周" → 确认卡片正常展示、命中高亮金粉可见

---

## Risks and Handling

| 风险 | 处理 |
|------|------|
| 换 token 后旧 className 编译不报但样式全丢 → 视觉上"回到默认灰" | 改完 tailwind.config.js 立刻全局 grep 旧 token 名，确认零残留 |
| 深色底 + 紫色系对比度不够 → 文字难读 | 所有文字色值用 WCAG AA 校验：violet-200 (#ddd6fe) 对 night (#0a0617) 的对比度 ≈ 11:1，violet-400 (#a78bfa) ≈ 7:1，均达标 |
| 星空粒子背景过重 → 低端设备掉帧 | 只用 `radial-gradient` 不用 JS 粒子库；伪元素最多 15 个点；`@media (prefers-reduced-motion: reduce)` 禁用动画 |
| Cinzel 字体加载失败 → fallback 到 serif | tailwind fontFamily 数组里 `"Cinzel", "Georgia", "Songti SC", serif`，已有稳妥 fallback |
| 白屏（CSS 编译挂） | 改完 index.css 立刻 `Invoke-WebRequest /src/index.css` 验 200；若白屏删 `.vite` 缓存用 `vite --force` |

---

## 待用户确认

1. **明暗基调**：深色紫（深紫夜空 + 水晶玻璃）vs 浅色紫（米白底 + 淡紫 + 金边）？—— 我推荐**深色**，魔法氛围最足
2. **魔法配件 A-I**：全部要？还是删减？
3. **整体风格方向**：暗夜魔法图书馆 vs 塔罗牌占卜桌 vs 霍格沃茨风格？—— 我推荐**暗夜魔法图书馆**，和"找回记忆"的产品隐喻最搭
