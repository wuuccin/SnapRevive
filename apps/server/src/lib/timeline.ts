import type { Trip, TripDay, Shot } from "@snaprevive/shared";

export interface TripOverrideData {
  name?: string | null;
  excludedIds?: string[];
}

const DAY_MS = 86_400_000;

/** 本地日期字符串 YYYY-MM-DD，避免 UTC 偏移导致日期错位 */
export function formatLocalDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  return Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS,
  );
}

/** 把“杭州市西湖区 / 杭州东站 / 浙江省杭州市”归一成“杭州”这类短地名 */
export function normalizeLocation(value: string | null): string | null {
  if (!value) return null;
  let location = value.trim().replace(/^中国/, "");
  if (!location) return null;
  const province = location.indexOf("省");
  if (province >= 0 && province < location.length - 1) {
    location = location.slice(province + 1);
  }
  const city = location.indexOf("市");
  if (city > 0) return location.slice(0, city);
  location = location
    .replace(/(国际)?机场.*$/, "")
    .replace(/(火车)?[东西南北]?站.*$/, "")
    .replace(/[区县].*$/, "");
  return location.trim() || value.trim();
}

/** 同一城市的分组键：中文城市名取前两个字，足够把“杭州/杭州东站”归到一起 */
function locationKey(location: string): string {
  return location.slice(0, 2);
}

export interface DueOptions {
  today: string;
  days?: number;
}

/** 未来 N 天内、尚未完成的到期截图，按日期升序 */
export function buildDue(shots: Shot[], options: DueOptions): Shot[] {
  const today = options.today;
  const end = addDays(today, options.days ?? 14);
  return shots
    .filter(
      (shot) =>
        shot.status === "done" &&
        shot.contentTime !== null &&
        shot.contentTime >= today &&
        shot.contentTime <= end &&
        shot.todoStatus !== "done",
    )
    .sort((a, b) => (a.contentTime ?? "").localeCompare(b.contentTime ?? ""));
}

/** 用户手动加入、尚未完成的待办，按到期日升序（无日期排最后） */
export function buildOpenTodos(shots: Shot[]): Shot[] {
  return shots
    .filter((shot) => shot.todoStatus === "open")
    .sort((a, b) => (a.contentTime ?? "9999-12-31").localeCompare(b.contentTime ?? "9999-12-31"));
}

function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? values[0]!;
}

function toDays(shots: Shot[]): TripDay[] {
  const days = new Map<string, Shot[]>();
  for (const shot of shots) {
    const date = shot.contentTime!;
    const list = days.get(date) ?? [];
    list.push(shot);
    days.set(date, list);
  }
  return [...days.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, list]) => ({ date, shots: list }));
}

/**
 * 按地点 + 时间间隔聚合行程：
 * 同城截图按内容时间排序，相邻间隔超过 3 天就切成两段，至少 2 张才算一段。
 */
export function buildTrips(
  shots: Shot[],
  overrides: Record<string, TripOverrideData> = {},
): Trip[] {
  const dated = shots
    .filter((shot) => shot.status === "done" && shot.contentTime && shot.location)
    .sort((a, b) => (a.contentTime ?? "").localeCompare(b.contentTime ?? ""));

  const grouped = new Map<string, { location: string; shots: Shot[] }>();
  for (const shot of dated) {
    const location = normalizeLocation(shot.location);
    if (!location || location.length < 2) continue;
    const key = locationKey(location);
    let bucket = grouped.get(key);
    if (!bucket) {
      bucket = { location, shots: [] };
      grouped.set(key, bucket);
    }
    bucket.shots.push(shot);
  }

  const trips: Trip[] = [];
  for (const [key, bucket] of grouped) {
    const clusters: Shot[][] = [];
    let current: Shot[] = [];
    for (const shot of bucket.shots) {
      const previous = current[current.length - 1];
      if (previous && diffDays(previous.contentTime!, shot.contentTime!) > 3) {
        clusters.push(current);
        current = [];
      }
      current.push(shot);
    }
    if (current.length > 0) clusters.push(current);

    for (const cluster of clusters) {
      const startDate = cluster[0]!.contentTime!;
      const tripKey = `${key}|${startDate}`;
      const override = overrides[tripKey];
      const excluded = new Set(override?.excludedIds ?? []);
      const visible = cluster.filter((shot) => !excluded.has(shot.id));
      if (visible.length < 2) continue;

      const days = toDays(visible);
      const location = mostCommon(
        visible.map((shot) => normalizeLocation(shot.location) ?? shot.location!).filter(Boolean),
      );
      trips.push({
        key: tripKey,
        location,
        name: override?.name?.trim() || defaultTripName(location, days.length),
        startDate: days[0]!.date,
        endDate: days[days.length - 1]!.date,
        shots: visible,
        days,
      });
    }
  }

  return trips.sort((a, b) => b.startDate.localeCompare(a.startDate));
}

function defaultTripName(location: string, dayCount: number): string {
  return dayCount > 1 ? `${location} ${dayCount} 日行程` : `${location} 行程`;
}
