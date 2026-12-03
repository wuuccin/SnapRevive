import { NavLink } from "react-router-dom";
import { useLibrary } from "../library";
import { CrystalBall } from "./CrystalBall";
import { CrystalMenu } from "./CrystalMenu";

const ITEMS = [
  { to: "/overview", icon: "🗂", label: "截图总览" },
  { to: "/categories", icon: "🏷", label: "截图分类" },
  { to: "/folders", icon: "📚", label: "收藏夹" },
  { to: "/todo", icon: "✅", label: "待办" },
];

export function SideNav() {
  const { shots, folders } = useLibrary();

  const categoryCount = new Set(shots.map((s) => s.docType)).size;
  const todoCount = shots.filter((s) => s.status !== "done").length;
  const counts: Record<string, number> = {
    "/overview": shots.length,
    "/categories": categoryCount,
    "/folders": folders.length,
    "/todo": todoCount,
  };

  return (
    <nav className="md:sticky md:top-16 md:self-start">
      {/* 水晶球贴纸（桌面端，可点击） */}
      <div className="mb-3 hidden flex-col items-center gap-1 rounded-2xl border border-violet-500/20 bg-night-2/50 px-3 py-6 text-center backdrop-blur-sm transition hover:border-violet-400/50 hover:bg-night-2/70 md:flex">
        <div
          className="drop-shadow-[0_0_26px_rgba(167,139,250,0.55)]"
          style={{ animation: "float 8s ease-in-out infinite" }}
        >
          <CrystalMenu>
            <CrystalBall size={124} />
          </CrystalMenu>
        </div>
        <span className="label-cn-display mt-1.5 text-lg gold-text">记忆水晶球</span>
        <span className="text-xs text-violet-300/80">点我，唤醒一段记忆</span>
      </div>

      <ul className="flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible md:pb-0">
        {ITEMS.map((item) => (
          <li key={item.to} className="shrink-0 md:shrink">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm transition ${
                  isActive
                    ? "border-amber-400/50 bg-gradient-to-r from-violet-600/40 to-violet-500/5 text-ink shadow-[0_0_18px_-6px_rgba(251,191,36,0.6)]"
                    : "border-transparent text-violet-300 hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-ink"
                }`
              }
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <span className="text-base">{item.icon}</span>
                {item.label}
              </span>
              <span className="rounded-full bg-night/60 px-2 py-0.5 text-xs text-amber-300">
                {counts[item.to] ?? 0}
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
