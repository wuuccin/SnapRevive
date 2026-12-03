import { Link, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLibrary } from "../library";
import { DecorativeStickers } from "./DecorativeStickers";
import { MouseParticleField } from "./MouseParticleField";
import { SideNav } from "./SideNav";

export function AppShell() {
  const { shots, refresh } = useLibrary();
  const navigate = useNavigate();
  const doneCount = shots.filter((s) => s.status === "done").length;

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
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-2.5">
            <Link to="/" className="flex items-center gap-3">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 text-white shadow-[0_0_20px_-2px_rgba(139,92,246,0.6)]">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
                </svg>
              </span>
              <div className="leading-tight">
                <div className="label-display text-xl gold-text">SnapRevive</div>
                <div className="text-xs text-violet-300/90">一句话唤醒你的记忆水晶</div>
              </div>
            </Link>
            <div className="flex items-center gap-2.5 text-sm">
              <span className="hidden rounded-full bg-night-2/80 px-3 py-1 text-violet-300 shadow-crystal sm:inline">
                已唤醒 <b className="text-amber-300">{doneCount}</b> 颗
              </span>
              <Link to="/demo" className="btn-ghost !px-3.5 !py-2">
                演示
              </Link>
              <button onClick={resetSpace} className="btn-ghost !px-3.5 !py-2">
                清空
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-5 py-4">
          <div className="grid gap-4 md:grid-cols-[248px_minmax(0,1fr)]">
            <aside>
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
