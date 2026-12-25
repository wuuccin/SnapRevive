import type { Shot } from "@snaprevive/shared";
import { Link } from "react-router-dom";

const WEEKS = 16;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function keyOf(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function toneFor(count: number): string {
  if (count <= 0) return "border border-violet-500/15 bg-violet-500/[0.09]";
  if (count === 1) return "bg-violet-500/35";
  if (count === 2) return "bg-violet-400/55";
  if (count <= 4) return "bg-violet-300/75";
  return "bg-amber-300/90 shadow-[0_0_8px_rgba(251,191,36,0.35)]";
}

/** 工作台底部的星尘日历：过去 12 周的记忆热力图 */
export function MemoryCalendar({ shots, total }: { shots: Shot[]; total: number }) {
  const today = startOfDay(new Date());
  const mondayOffset = (today.getDay() + 6) % 7;
  const weekEnd = addDays(today, 6 - mondayOffset);
  const start = addDays(weekEnd, -(WEEKS * 7 - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, index) => addDays(start, index));

  const byDay = new Map<string, number>();
  for (const shot of shots) {
    const key = keyOf(new Date(shot.capturedAt));
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  const weekStart = addDays(today, -mondayOffset);
  const weekCount = shots.filter(
    (shot) => startOfDay(new Date(shot.capturedAt)) >= weekStart,
  ).length;
  const monthCount = shots.filter((shot) => {
    const date = new Date(shot.capturedAt);
    return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
  }).length;

  let busiestLabel = "—";
  let busiestCount = 0;
  for (const [key, count] of byDay) {
    if (count > busiestCount) {
      const [, month, day] = key.split("-").map(Number);
      busiestCount = count;
      busiestLabel = `${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
    }
  }

  return (
    <div className="panel flex flex-col p-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <div className="text-[0.6rem] uppercase leading-none tracking-[0.24em] text-violet-300/45">
            memory constellation
          </div>
          <h2 className="label-cn-display mt-1.5 text-lg gold-text">星尘日历</h2>
          <p className="mt-0.5 text-xs text-violet-400/65">
            过去 16 周 · 共 {total} 段记忆
          </p>
        </div>
        <Link
          to="/overview"
          className="shrink-0 text-xs text-amber-300/90 transition hover:text-amber-200"
        >
          时间线 →
        </Link>
      </div>

      <div className="mt-1 flex flex-1 items-start gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <div className="grid grid-rows-7 gap-1 pt-0.5 text-[0.58rem] leading-4 text-violet-400/35">
            <span>一</span>
            <span />
            <span>三</span>
            <span />
            <span>五</span>
            <span />
            <span>日</span>
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1">
            {days.map((day) => {
              const count = byDay.get(keyOf(day)) ?? 0;
              const future = day > today;
              const label = `${day.getMonth() + 1} 月 ${day.getDate()} 日 · ${count} 段记忆`;
              return (
                <div
                  key={day.toISOString()}
                  title={label}
                  className={`h-3.5 w-3.5 rounded-[3px] transition duration-200 hover:scale-125 hover:border-amber-300/50 sm:h-4 sm:w-4 ${toneFor(
                    future ? -1 : count,
                  )} ${future ? "opacity-25" : ""}`}
                />
              );
            })}
          </div>
        </div>

        <div className="hidden w-[88px] shrink-0 space-y-3 border-l border-violet-500/10 pl-3 sm:block">
          <div>
            <div className="text-[0.62rem] leading-none text-violet-400/50">本周唤醒</div>
            <div className="mt-1 text-lg leading-none text-amber-200">{weekCount}</div>
          </div>
          <div>
            <div className="text-[0.62rem] leading-none text-violet-400/50">本月唤醒</div>
            <div className="mt-1 text-lg leading-none text-violet-200">{monthCount}</div>
          </div>
          <div>
            <div className="text-[0.62rem] leading-none text-violet-400/50">最活跃</div>
            <div className="mt-1 text-sm leading-none tabular-nums text-violet-300/90">
              {busiestLabel}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[0.62rem] text-violet-400/50">
        <span>每一格是一天</span>
        <span className="flex items-center gap-1">
          少
          <span className="h-2.5 w-2.5 rounded-[2px] bg-violet-500/[0.06]" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-violet-500/30" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-violet-300/70" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-300/85" />
          多
        </span>
      </div>
    </div>
  );
}
