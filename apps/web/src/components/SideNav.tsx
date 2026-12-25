import type { Shot } from "@snaprevive/shared";
import { Link, NavLink } from "react-router-dom";
import { useLibrary } from "../library";
import { CrystalBall } from "./CrystalBall";
import { CrystalMenu } from "./CrystalMenu";

type NavItem = { to: string; label: string; end?: boolean };

const ITEMS: NavItem[] = [
  { to: "/", label: "工作台", end: true },
  { to: "/overview", label: "截图总览" },
  { to: "/categories", label: "截图分类" },
  { to: "/trips", label: "行程" },
  { to: "/folders", label: "收藏夹" },
  { to: "/todo", label: "待办" },
];

function NavIcon({ to, className = "h-4 w-4" }: { to: string; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };
  switch (to) {
    case "/":
      return (
        <svg {...common}>
          <path d="M4 10.5 12 4l8 6.5" />
          <path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );
    case "/overview":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      );
    case "/categories":
      return (
        <svg {...common}>
          <path d="M20.4 13.6l-6.8 6.8a2 2 0 0 1-2.8 0L4 13.6A2 2 0 0 1 3.4 12V5.4A2 2 0 0 1 5.4 3.4H12a2 2 0 0 1 1.4.6l7 7a1.4 1.4 0 0 1 0 2.6z" />
          <circle cx="8" cy="8" r="1.2" />
        </svg>
      );
    case "/trips":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.2" />
          <path d="M15.6 8.4l-2.2 5-5 2.2 2.2-5 5-2.2z" />
        </svg>
      );
    case "/folders":
      return (
        <svg {...common}>
          <path d="M3.8 7.2a2 2 0 0 1 2-2h3.4l1.8 1.9h7.2a2 2 0 0 1 2 2v7.7a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2V7.2z" />
          <path d="M8 12.4h8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.2" />
          <path d="M8.4 12.4l2.4 2.4 4.8-5.2" />
        </svg>
      );
  }
}

function daysLeft(date: string): number {
  const target = new Date(`${date}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function dueText(days: number): string {
  if (days <= 0) return "今天";
  if (days === 1) return "明天";
  return `${days} 天`;
}

function StarReport({ due }: { due: Shot[] }) {
  const near = due.filter((shot) => daysLeft(shot.contentTime!) <= 7);

  return (
    <div className="mt-3 shrink-0 border-t border-violet-500/15 pt-3">
      <div className="flex items-center justify-between px-1">
        <span className="label-cn-display text-sm text-ink">近 7 天星象</span>
        <span className="text-[0.68rem] text-violet-400/60">{near.length} 项</span>
      </div>

      {near.length === 0 ? (
        <div className="mt-2 rounded-xl border border-dashed border-violet-500/15 px-2.5 py-3 text-[0.7rem] leading-relaxed text-violet-400/60">
          未来 7 天很安静。
          <Link to="/" className="ml-1 text-amber-300/80 hover:text-amber-200">
            去收集一段新记忆 →
          </Link>
        </div>
      ) : (
        <ul className="mt-2 space-y-0.5">
          {near.slice(0, 3).map((shot) => {
            const days = daysLeft(shot.contentTime!);
            return (
              <li key={shot.id}>
                <Link
                  to={`/s/${shot.id}`}
                  className="group flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition hover:bg-violet-500/10"
                >
                  <span className="w-9 shrink-0 text-[0.68rem] tabular-nums text-violet-400/70">
                    {shot.contentTime?.slice(5)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-ink-soft transition group-hover:text-ink">
                    {shot.title || shot.filename}
                  </span>
                  <span
                    className={`shrink-0 text-[0.68rem] ${
                      days <= 3 ? "text-amber-300" : "text-violet-400/60"
                    }`}
                  >
                    {dueText(days)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Link
        to="/overview"
        className="mt-1.5 flex items-center justify-between rounded-lg px-1.5 py-1 text-[0.7rem] text-violet-400/65 transition hover:text-amber-200"
      >
        <span>查看全部星象</span>
        <span>→</span>
      </Link>
    </div>
  );
}

export function SideNav() {
  const { folders, counts, timeline } = useLibrary();

  const categoryCount = Object.values(counts.byDocType).filter((n) => n > 0).length;
  const navCounts: Record<string, number> = {
    "/overview": counts.total,
    "/categories": categoryCount,
    "/trips": timeline.trips.length,
    "/folders": folders.length,
    "/todo": counts.todo + counts.openTodos,
  };

  return (
    <>
      {/* 移动端：横向星轨 */}
      <nav aria-label="主导航" className="md:hidden">
        <div className="grid grid-cols-6 gap-1 rounded-2xl border border-violet-500/15 bg-night-2/45 p-1.5 backdrop-blur-md">
          {ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 transition ${
                  isActive
                    ? "bg-amber-400/10 text-amber-200 shadow-[0_0_18px_-8px_rgba(251,191,36,0.8)]"
                    : "text-violet-300/75 hover:bg-violet-500/10 hover:text-ink"
                }`
              }
            >
              <NavIcon to={item.to} className="h-4 w-4" />
              <span className="max-w-full truncate text-[0.66rem] leading-none">
                {item.label}
              </span>
              {item.to === "/" ? (
                <span className="text-[0.62rem] leading-none text-violet-400/50">✦</span>
              ) : (
                <span className="text-[0.62rem] leading-none text-amber-300/75">
                  {navCounts[item.to] ?? 0}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* 桌面端：星轨观测台 */}
      <nav
        aria-label="主导航"
        className="relative hidden h-full flex-col rounded-[26px] border border-violet-500/15 bg-[linear-gradient(180deg,rgba(26,16,48,0.72),rgba(10,6,23,0.28))] px-3.5 py-4 shadow-[0_0_0_1px_rgba(139,92,246,0.04),0_24px_60px_-36px_rgba(0,0,0,0.9)] backdrop-blur-md md:flex"
      >
        {/* 水晶舱 */}
        <div className="relative flex shrink-0 flex-col items-center px-1 text-center">
          <div className="mb-1 flex items-center gap-2 text-[0.64rem] uppercase tracking-[0.26em] text-violet-300/50">
            <span className="h-px w-6 bg-gradient-to-r from-transparent to-violet-400/40" />
            记忆观测台
            <span className="h-px w-6 bg-gradient-to-l from-transparent to-violet-400/40" />
          </div>

          <div className="relative flex h-[148px] w-[148px] items-center justify-center">
            <span className="pointer-events-none absolute inset-0 rounded-full border border-violet-400/15" />
            <span
              className="pointer-events-none absolute inset-[9px] rounded-full border border-dashed border-violet-300/20"
              style={{ animation: "spin-slow 52s linear infinite" }}
            />
            <span className="pointer-events-none absolute inset-[22px] rounded-full border border-amber-300/10" />
            <span className="pointer-events-none absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-300/80 shadow-[0_0_12px_3px_rgba(251,191,36,0.45)]" />
            <div className="relative z-10" style={{ animation: "float 9s ease-in-out infinite" }}>
              <CrystalMenu>
                <CrystalBall size={112} />
              </CrystalMenu>
            </div>
          </div>

          <div className="label-cn-display mt-1 text-lg gold-text">记忆水晶球</div>
          <div className="mt-0.5 text-xs text-violet-300/75">点我，唤醒一段记忆</div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <span className="chip !px-2.5 !py-1 text-[0.68rem] text-violet-300/80">
              星尘 <b className="ml-0.5 text-amber-300">{counts.total}</b>
            </span>
            <span className="chip !px-2.5 !py-1 text-[0.68rem] text-violet-300/80">
              旅程 <b className="ml-0.5 text-amber-300">{timeline.trips.length}</b>
            </span>
          </div>
        </div>

        {/* 星轨导航 */}
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5" style={{ scrollbarWidth: "thin" }}>
          <div className="relative">
            <span
              aria-hidden
              className="rail-line pointer-events-none absolute bottom-0 left-[13px] top-0 w-px bg-gradient-to-b from-amber-300/25 via-violet-400/20 to-transparent"
            />
            <p className="relative z-10 mb-1.5 pl-8 text-[0.64rem] uppercase tracking-[0.24em] text-violet-400/45">
              星轨导航
            </p>
            <ul className="relative space-y-0.5">
              {ITEMS.map((item, index) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `group relative flex animate-fade-up items-center justify-between gap-2 rounded-xl py-2 pl-8 pr-2 text-sm transition ${
                        isActive
                          ? "bg-gradient-to-r from-amber-400/[0.09] via-violet-500/[0.08] to-transparent text-ink"
                          : "text-violet-300/85 hover:bg-violet-500/10 hover:text-ink"
                      }`
                    }
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`absolute left-[9px] top-1/2 h-[9px] w-[9px] -translate-y-1/2 rounded-full border transition ${
                            isActive
                              ? "star-node-active border-amber-200 bg-amber-300"
                              : "border-violet-400/35 bg-night-3 group-hover:scale-125 group-hover:border-violet-300 group-hover:bg-violet-400/40"
                          }`}
                        />
                        {isActive ? (
                          <span className="pointer-events-none absolute left-[18px] top-1/2 h-px w-3 -translate-y-1/2 bg-gradient-to-r from-amber-300/80 to-transparent" />
                        ) : null}
                        <span className="flex items-center gap-2.5 whitespace-nowrap">
                          <NavIcon to={item.to} className="h-4 w-4 opacity-80" />
                          {item.label}
                        </span>
                        {item.to === "/" ? null : (
                          <span
                            className={`rounded-full border px-1.5 py-0.5 text-[0.68rem] leading-none ${
                              isActive
                                ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                                : "border-violet-500/15 bg-night/50 text-violet-300/75"
                            }`}
                          >
                            {navCounts[item.to] ?? 0}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                  {item.to === "/" ? (
                    <div className="my-1 ml-8 h-px bg-gradient-to-r from-violet-400/20 to-transparent" />
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <StarReport due={timeline.due} />

        <div className="mt-2 flex shrink-0 items-center justify-center gap-1.5 pb-1 text-[0.64rem] tracking-wide text-violet-400/50">
          <span className="h-1 w-1 rounded-full bg-amber-300/60" />
          今夜星光正好
          <span className="h-1 w-1 rounded-full bg-amber-300/60" />
        </div>
      </nav>
    </>
  );
}
