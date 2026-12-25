import type { Trip } from "@snaprevive/shared";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useLibrary } from "../library";
import { useToast } from "../toast";

function monthLabel(month: string): string {
  const [year, value] = month.split("-");
  return `${year} 年 ${Number(value)} 月`;
}

function rangeLabel(trip: Trip): string {
  return trip.startDate === trip.endDate
    ? trip.startDate
    : `${trip.startDate} – ${trip.endDate}`;
}

export default function Trips() {
  const { timeline, refresh } = useLibrary();
  const { notify } = useToast();
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const months = useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const trip of timeline.trips) {
      const key = trip.startDate.slice(0, 7);
      const list = map.get(key) ?? [];
      list.push(trip);
      map.set(key, list);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [timeline.trips]);

  function startRename(trip: Trip) {
    setEditingKey(trip.key);
    setNameDraft(trip.name);
  }

  async function saveName(trip: Trip) {
    const name = nameDraft.trim();
    if (!name) return;
    if (name === trip.name) {
      setEditingKey(null);
      return;
    }
    setBusyKey(trip.key);
    try {
      await api.updateTrip(trip.key, { name });
      setEditingKey(null);
      await refresh();
      notify("行程已改名", "success");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusyKey(null);
    }
  }

  async function removeShot(trip: Trip, shotId: string) {
    setBusyKey(trip.key);
    try {
      await api.updateTrip(trip.key, { excludeShotId: shotId });
      await refresh();
      notify("已从这段旅程移出，截图仍在总览里", "success");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="label-cn-display text-2xl gold-text">记忆旅程</h1>
        <p className="mt-0.5 text-sm text-ink-soft">
          截图里的时间和地点，会自动拼成一段段旅程。
        </p>
      </div>

      {months.length === 0 ? (
        <div className="panel p-6 text-center text-sm text-violet-300/80">
          还没有可聚合的旅程。当截图里同时有「时间」和「地点」后，会自动出现在这里。
        </div>
      ) : (
        months.map(([month, trips]) => (
          <section key={month} className="space-y-2.5">
            <h2 className="label-cn-display text-lg gold-text">{monthLabel(month)}</h2>
            {trips.map((trip) => {
              const cover = trip.shots[0]!;
              const editing = editingKey === trip.key;
              return (
                <article key={trip.key} className="panel overflow-hidden">
                  <div className="grid gap-3 p-3.5 md:grid-cols-[170px_minmax(0,1fr)]">
                    <Link
                      to={`/s/${cover.id}`}
                      className="relative block aspect-[4/3] overflow-hidden rounded-lg border border-violet-500/20 bg-violet-950/40"
                    >
                      <img
                        src={api.thumbUrl(cover.id)}
                        alt={trip.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-night/75 px-2 py-0.5 text-xs text-amber-300">
                        {trip.days.length} 天
                      </span>
                    </Link>

                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        {editing ? (
                          <form
                            className="flex min-w-0 flex-1 items-center gap-1.5"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void saveName(trip);
                            }}
                          >
                            <input
                              autoFocus
                              value={nameDraft}
                              maxLength={40}
                              onChange={(event) => setNameDraft(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Escape") setEditingKey(null);
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-violet-500/30 bg-night/60 px-2.5 py-1.5 text-sm text-ink outline-none focus:border-amber-400/60"
                            />
                            <button
                              type="submit"
                              disabled={busyKey === trip.key}
                              className="chip text-xs hover:border-amber-400 hover:text-amber-200 disabled:opacity-50"
                            >
                              保存
                            </button>
                            <button
                              type="button"
                              className="chip text-xs"
                              onClick={() => setEditingKey(null)}
                            >
                              取消
                            </button>
                          </form>
                        ) : (
                          <>
                            <h3 className="truncate label-cn-display text-lg text-ink">
                              {trip.name}
                            </h3>
                            <button
                              type="button"
                              className="chip shrink-0 text-xs hover:border-violet-400"
                              onClick={() => startRename(trip)}
                            >
                              改名
                            </button>
                          </>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-violet-400/80">
                        {rangeLabel(trip)} · {trip.location} · {trip.shots.length} 张截图
                      </p>

                      <div className="mt-2 space-y-1.5 overflow-x-auto pb-1">
                        {trip.days.map((day) => (
                          <div key={day.date} className="flex items-center gap-2">
                            <span className="w-10 shrink-0 text-xs text-violet-400/70">
                              {day.date.slice(5)}
                            </span>
                            <div className="flex gap-1.5">
                              {day.shots.map((shot) => (
                                <div key={shot.id} className="group relative">
                                  <Link
                                    to={`/s/${shot.id}`}
                                    title={shot.title || shot.filename}
                                    className="block h-12 w-12 overflow-hidden rounded-md border border-violet-500/20 transition hover:border-violet-400/60"
                                  >
                                    <img
                                      src={api.thumbUrl(shot.id)}
                                      alt={shot.title || shot.filename}
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                    />
                                  </Link>
                                  <button
                                    type="button"
                                    title="从这段旅程移出（不会删除截图）"
                                    disabled={busyKey === trip.key}
                                    onClick={() => removeShot(trip, shot.id)}
                                    className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-night text-xs text-violet-300 ring-1 ring-violet-500/40 hover:text-red-300 group-hover:flex disabled:opacity-50"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ))
      )}
    </div>
  );
}
