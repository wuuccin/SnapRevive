import { Link, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLibrary } from "../library";
import { DecorativeStickers } from "./DecorativeStickers";
import { MouseParticleField } from "./MouseParticleField";
import { SideNav } from "./SideNav";

export function AppShell() {
  const { counts, refresh } = useLibrary();
  const navigate = useNavigate();
  const doneCount = counts.done;

  async function resetSpace() {
    await api.reset();
    await refresh();
    navigate("/");
  }

  return (
    <>
      <MouseParticleField />
      <DecorativeStickers />
      <div className="relative z-10 min-h-screen">
        <header className="sticky top-0 z-20 border-b border-violet-500/20 bg-night/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-5 py-2.5 sm:px-6">
            <Link to="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 text-white shadow-[0_0_20px_-2px_rgba(139,92,246,0.6)]">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
                </svg>
              </span>
              <div className="min-w-0 leading-tight">
                <div className="label-display truncate text-lg gold-text sm:text-xl">SnapRevive</div>
                <div className="hidden text-xs text-violet-300/90 sm:block">一句话唤醒你的记忆水晶</div>
              </div>
            </Link>
            <div className="flex shrink-0 items-center gap-2 text-sm">
              <span className="hidden rounded-full bg-night-2/80 px-3 py-1 text-violet-300 shadow-crystal sm:inline">
                已唤醒 <b className="text-amber-300">{doneCount}</b> 颗
              </span>
              <Link to="/demo" className="btn-ghost whitespace-nowrap !px-3 !py-2 sm:!px-3.5">
                演示
              </Link>
              <button onClick={resetSpace} className="btn-ghost whitespace-nowrap !px-3 !py-2 sm:!px-3.5">
                清空
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1400px] px-6 py-4">
          <div className="grid gap-6 md:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="relative md:sticky md:top-[4.5rem] md:h-[calc(100vh-5.5rem)]">
              {/* 把星云延伸到页面左侧留白，避免侧栏“浮”在左上角 */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-8 -left-28 hidden w-28 bg-[radial-gradient(ellipse_at_left,rgba(124,58,237,0.12),transparent_72%)] md:block"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-8 -left-8 hidden w-px bg-gradient-to-b from-transparent via-violet-400/20 to-transparent md:block"
              />
              <SideNav />
            </aside>
            <main className="min-w-0">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </>
  );
}
