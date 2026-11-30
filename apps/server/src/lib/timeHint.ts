export interface DateRange {
  from: string;
  to: string;
}

function format(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function range(start: Date, end: Date): DateRange {
  return { from: format(start), to: format(end) };
}

export function parseTimeHint(query: string, now = new Date()): DateRange | null {
  const year = now.getFullYear();
  const month = now.getMonth();

  if (query.includes("上个月")) {
    return range(new Date(year, month - 1, 1), new Date(year, month, 0));
  }
  if (query.includes("这个月") || query.includes("本月")) {
    return range(new Date(year, month, 1), new Date(year, month + 1, 0));
  }
  if (query.includes("上周")) {
    const day = now.getDay() === 0 ? 7 : now.getDay();
    const monday = new Date(year, month, now.getDate() - day - 6);
    return range(monday, new Date(year, month, now.getDate() - day));
  }
  if (query.includes("本周") || query.includes("这周")) {
    const day = now.getDay() === 0 ? 7 : now.getDay();
    return range(new Date(year, month, now.getDate() - day + 1), now);
  }
  if (query.includes("昨天")) {
    const yesterday = new Date(year, month, now.getDate() - 1);
    return range(yesterday, yesterday);
  }
  if (query.includes("今天")) {
    return range(now, now);
  }
  return null;
}
