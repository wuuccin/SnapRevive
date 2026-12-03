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
