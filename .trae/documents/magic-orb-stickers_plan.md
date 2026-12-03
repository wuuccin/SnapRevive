# SnapRevive 魔法球 + 贴纸动效实施计划

## 视觉三要素

**Visual Thesis**：界面中央悬浮一颗发光的水晶球（直径 140-160px），球面就是搜索入口。输入咒语时球内粒子共振、光纹流动；按下施法，命中的截图缩略图像被念出来的记忆水晶从球里"喷"向下方的卡片网格。背景漂浮 6-8 颗不同大小的装饰水晶/星芒/符文贴纸，缓慢旋转 + 上下浮动。

**Interaction Thesis**：
1. 魔法球 idle → 双层旋转光环 + 内部粒子呼吸光晕
2. focus 搜索框 → 球体共振（微震 + 光晕增强 + 内部星芒闪烁频率加快）
3. 施法（submit）→ 球心迸发光环脉冲 + 命中数量的缩略图从球内按瀑布动画"飞"到 ShotGrid 位置
4. 点击球下半部 → 弹出 radial menu（添加图片 / 搜索历史 / 查看内部详情）

**贴纸元素**：浮动水晶 💎 · 星芒 ✦ · 符文 🜂 🜄 🜅 · 月亮 🌙（不同大小、透明度、z-index），纯 CSS `position: fixed` + `animation: float` + `animation: spin-slow`。

---

## Repository Research

### 当前布局结构（Workspace）
```
header (sticky)
  Logo | 副标题 | 已唤醒数 | 演示/清空按钮

max-w-7xl px-5 py-4
  260px aside | minmax(0,1fr) main
    QuickQueries    | [SearchBar] ← 魔法球要替代/升级这里？
    StatsBar        | 结果条 / FilterChips
    CategoryBars    | UploadDropzone
    TagCloud        | ShotGrid（卡片瀑布）
    RecentActivity
```
SearchBar 当前是一个施法环（spell-ring）造型，已就位。**魔法球 = 把 SearchBar 升级成球体**，位置在 main 最上方居中，球下方是功能面板（展开弹层的位置），再下方是 ShotGrid。

### 动效基础设施
- **零动效库**：无 framer-motion / gsap / three.js —— 纯 CSS keyframes 驱动
- 当前 keyframes（tailwind.config.js）：6 套 —— fade-up / scale-in / twinkle / spell-pulse / orbit-cw / orbit-ccw
- 本 plan 将新增：float / spin-slow / breathe / pulse-burst / float-out（飞出动画）
- **纯 SVG 贴纸**：不用 canvas，全用内联 SVG + CSS transform

### 不变量
- 后端 API、数据流、搜索逻辑
- react-router-dom 路由
- 卡片（ShotCard）内部结构 —— 只影响"出场方式"

---

## 功能拆解（3 层，可按依赖顺序实施）

### Layer 1 · 背景贴纸装饰（独立、不影响任何功能）
6-8 颗随机位置的装饰元素漂浮在 body 背景层（z-index: 0，pointer-events: none）：
- 2 颗大水晶（32px + 48px）· 1 颗发光星芒（24px）· 2 颗符文（16px × 2）· 1 颗月亮（28px）· 1-2 颗小星点

### Layer 2 · 魔法球入口（替代/升级 SearchBar）
```
         ╭─────────╮
        ╱  ✦ 搜索框  ╲      ← 球面上有一个搜索 input
       │   内层粒子    │      ← 双层旋转光环（复用 orbit-cw/ccw）
       │   呼吸光晕    │      ← spell-pulse 升级版（球心脉动）
        ╲   ✦ 施法按钮  ╱
         ╰──────┬──────╯
                │ 点击球底部
         ╭──────▼──────╮
         │ ✦ 添加图片   │     ← radial menu（3 项）
         │ ✦ 搜索历史   │
         │ ✦ 魔法详情   │
         ╰────────────╯
```
- **球形态**：`border-radius: 50%` + 两层 `box-shadow`（inner 玻璃折射 + outer 紫金光晕）+ `backdrop-blur`
- **尺寸**：桌面 150-160px，移动 120-130px
- **球内搜索框**：绝对定位在球面上半部分，透明背景，placeholder 更小（"念出咒语…"）
- **施法按钮**：球心金色圆形，submit 时 `transform: scale(1.2)` + `box-shadow` 脉冲 0.5s
- **粒子动画**：球内 3-5 个 SVG 星点，各自 `animation: orbit` 不同 duration
- **命中数发光**：搜索有结果时，球心显示数字（"✨ 5"），用 `animation: pulse-glow 1.6s infinite`

### Layer 3 · 截图飞出动画
- 搜索 submit → 命中结果数量个缩略图（从 `api.imageUrl(id)` 取）
- 缩略图从魔法球中心 `transform: translate(0,0) scale(0.1)` 起始
- 沿不同角度飞向 ShotGrid 中对应卡片的最终位置（`transform: translate(var(--tx), var(--ty)) scale(1)`）
- 每个延迟 80ms，持续 800ms ease-out + bounce 末端
- **实现方式**：用 React `useRef` 记录 ShotGrid 卡片位置，计算 translate 距离，用 CSS custom property 注入

---

## Files and Modules

### Layer 1 · 背景贴纸
| 文件 | 改动 |
|------|------|
| `components/DecorativeStickers.tsx`（新建） | 独立组件，渲染 8 颗随机位置 SVG 贴纸，position: fixed + pointer-events: none |
| `index.css` | 新增 keyframes `float` / `spin-slow` / `breathe` |
| `Workspace.tsx` | 引入 `<DecorativeStickers />` 在 header 下方 body 根 |

### Layer 2 · 魔法球
| 文件 | 改动 |
|------|------|
| `components/CrystalBall.tsx`（新建） | 核心组件，包含：球体容器 / 双层光环 / 内部粒子 / 球面上搜索框 / 施法按钮 / 结果数发光 / 底部 radial menu |
| `components/SearchBar.tsx`（删除或改壳） | CrystalBall 内嵌它的核心逻辑，或将组件改成"被包裹"模式 |
| `index.css` | 新增 `.crystal-ball` / `.crystal-ring` / `.crystal-particles` / `.crystal-menu` 组件类 |
| `tailwind.config.js` | 新增 keyframes `pulse-burst` / `spin-slow` / `resonate` |
| `Workspace.tsx` | 用 `<CrystalBall>` 替换 `<SearchBar>` 位置，传 value/onChange/onSubmit/busy props |

### Layer 3 · 飞出动画
| 文件 | 改动 |
|------|------|
| `components/CrystalBall.tsx` | 新增 `onSummon` 回调，submit 后 emit 命中 shot.id 数组 + 缩略图 |
| `components/ShotGrid.tsx` | 接收 `summoned` ids，对每个卡片先 render 一个绝对定位"飞出起始副本"，动画结束后自然显示正常卡片 |
| `index.css` | 新增 keyframes `float-out`（translate + scale + opacity） |
| `Workspace.tsx` | 接 `onSummon` callback → 传到 ShotGrid |

### 可选 · 贴纸 SVG 资产
| 文件 | 改动 |
|------|------|
| `components/stickers/*.svg`（新建 6 个） | 内联 SVG 字符串导出，水晶 / 星芒 / 符文 / 月亮 / 星点 |

---

## Implementation Steps（依赖顺序）

1. **tailwind.config.js + index.css 扩 keyframes** —— 加 float / spin-slow / breathe / pulse-burst / float-out / resonate（零依赖，先做）
2. **DecorativeStickers.tsx** —— 背景贴纸层，纯装饰无交互，独立可测
3. **CrystalBall.tsx（初版：静态球 + 光环 + 粒子 + 搜索框）** —— 核心组件，替代 SearchBar 位置
4. **CrystalBall radial menu** —— 点击球底部展开功能面板
5. **CrystalBall 结果数发光** —— 搜索有结果时球心显示数字 + 脉动
6. **飞出动画（Layer 3）** —— submit 后缩略图从球到卡片位置
7. **整体清理 + 微调** —— 调整球尺寸、贴纸位置、飞出动画曲线

---

## Dependencies and Considerations

- **魔法球不移动卡片位置**：ShotGrid 仍在下方正常渲染，飞出动画是球→卡片的"视觉暗示"，不是真实 DOM 转移（避免复杂的 position 计算）
- **移动端**：魔法球缩小到 120px，内部搜索框宽度调小，功能面板改成 bottom sheet 而非 radial
- **性能**：背景贴纸只 8 颗，都是纯 SVG + CSS transform（GPU 加速），不触发重排。飞出动画用 `transform` + `opacity`（同样 GPU）
- **可访问性**：贴纸层 `pointer-events: none` + `aria-hidden="true"`；魔法球搜索框仍是原生 `<input>`，keyboard 正常 focus
- **降级**：`@media (prefers-reduced-motion: reduce)` 禁用所有装饰动画，保留球体静态形态

---

## Validation

1. `tsc --noEmit` → 0 错误
2. `vite build` → 成功
3. 无魔法球时 Workspace 布局不塌陷（组件独立挂载）
4. 魔法球搜索框可正常输入 + 回车提交 → 后端搜索正常 → 结果展示正常
5. 背景贴纸不遮挡任何交互（pointer-events: none）
6. 飞出动画：submit → 命中缩略图从球飞出 → ShotGrid 正常显示卡片

---

## Risks

| 风险 | 处理 |
|------|------|
| 魔法球塞搜索框空间不够 | 球扩大到 160px；或搜索框做球上方悬浮的 append 气泡（submit 动画更有层次） |
| 飞出动画 translate 计算不准（卡片位置变了） | 用 `position: absolute` + 从球到卡片的固定偏移；或简化成球→网格中心的瀑布下落 |
| CSS keyframes 过多导致 tailwind.config.js 臃肿 | 抽一部分到 `index.css @keyframes` 全局层，tailwind 只保留 utility class |
| 贴纸数量过多性能差 | 控制在 8 颗内，统一 `animation-duration: 12-24s`（慢动效 = GPU 空闲） |

---

## 可选范围（批准后决定）

以下是可以同时做的小功能，不影响主路径：
- [ ] 魔法球 idle 时显示最近一张截图的缩略图（"水晶映照"）
- [ ] 背景贴纸随机生成位置（每次 page load 不同）
- [ ] 搜索结果 = 0 时，球心显示 ✧ 闪烁（"咒语没找到回响"）
- [ ] 飞出动画的缩略图带 `filter: blur(1px)` 效果，靠近卡片时 blur 清零（魔法聚焦）
