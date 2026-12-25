import type { Shot } from "@snaprevive/shared";
import { describe, expect, it } from "vitest";
import { addDays, buildDue, buildOpenTodos, buildTrips, normalizeLocation } from "./timeline";

function shot(
  overrides: Partial<Shot> & { id: string; contentTime?: string | null; location?: string | null },
): Shot {
  return {
    sessionId: "s1",
    filename: `${overrides.id}.png`,
    width: 100,
    height: 80,
    phash: "0000000000000000",
    dupCount: 1,
    title: overrides.id,
    summary: "",
    docType: "其他",
    contentTime: null,
    location: null,
    entities: [],
    tags: [],
    ocrText: "",
    status: "done",
    error: null,
    capturedAt: "2026-11-01T00:00:00.000Z",
    isFavorited: false,
    folderId: null,
    todoStatus: null,
    ...overrides,
  };
}

describe("时间线派生", () => {
  it("地点归一化到城市级前缀", () => {
    expect(normalizeLocation("杭州市西湖区")).toBe("杭州");
    expect(normalizeLocation("浙江省杭州市")).toBe("杭州");
    expect(normalizeLocation("杭州东站")).toBe("杭州");
    expect(normalizeLocation("西湖区")).toBe("西湖");
    expect(normalizeLocation(null)).toBeNull();
  });

  it("日期加减不跨时区漂移", () => {
    expect(addDays("2026-12-05", 14)).toBe("2026-12-19");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("到期雷达只取未来 14 天且未完成的截图", () => {
    const shots = [
      shot({ id: "today", contentTime: "2026-12-05" }),
      shot({ id: "soon", contentTime: "2026-12-06" }),
      shot({ id: "edge", contentTime: "2026-12-19" }),
      shot({ id: "out", contentTime: "2026-12-20" }),
      shot({ id: "past", contentTime: "2026-12-04" }),
      shot({ id: "done", contentTime: "2026-12-07", todoStatus: "done" }),
      shot({ id: "pending", contentTime: "2026-12-08", status: "pending" }),
      shot({ id: "no-date", contentTime: null }),
    ];
    expect(buildDue(shots, { today: "2026-12-05" }).map((item) => item.id)).toEqual([
      "today",
      "soon",
      "edge",
    ]);
  });

  it("同城截图按 3 天间隔切成多段行程，少量截图不成行", () => {
    const shots = [
      shot({ id: "hz1", contentTime: "2026-11-10", location: "杭州" }),
      shot({ id: "hz2", contentTime: "2026-11-11", location: "杭州市西湖区" }),
      shot({ id: "hz3", contentTime: "2026-11-12", location: "杭州东站" }),
      shot({ id: "hz4", contentTime: "2026-11-25", location: "杭州" }),
      shot({ id: "hz5", contentTime: "2026-11-26", location: "杭州" }),
      shot({ id: "sh1", contentTime: "2026-11-10", location: "上海" }),
      shot({ id: "sh2", contentTime: "2026-11-11", location: "上海虹桥站" }),
      shot({ id: "bj1", contentTime: "2026-11-10", location: "北京" }),
    ];

    const trips = buildTrips(shots);
    expect(trips).toHaveLength(3);
    const first = trips.find((trip) => trip.key === "杭州|2026-11-10");
    expect(first?.days.length).toBe(3);
    expect(first?.shots.map((item) => item.id)).toEqual(["hz1", "hz2", "hz3"]);
    expect(trips.some((trip) => trip.key === "杭州|2026-11-25")).toBe(true);
    expect(trips.some((trip) => trip.key === "北京|2026-11-10")).toBe(false);
  });

  it("行程覆盖支持改名与移出误分组截图", () => {
    const shots = [
      shot({ id: "a", contentTime: "2026-11-10", location: "杭州" }),
      shot({ id: "b", contentTime: "2026-11-11", location: "杭州" }),
      shot({ id: "c", contentTime: "2026-11-12", location: "杭州" }),
    ];
    const trips = buildTrips(shots, {
      "杭州|2026-11-10": { name: "杭州看展", excludedIds: ["c"] },
    });
    expect(trips).toHaveLength(1);
    expect(trips[0]?.name).toBe("杭州看展");
    expect(trips[0]?.shots.map((item) => item.id)).toEqual(["a", "b"]);
    expect(trips[0]?.days.map((day) => day.date)).toEqual(["2026-11-10", "2026-11-11"]);
  });

  it("移出后不足两张的行程会消失", () => {
    const trips = buildTrips(
      [
        shot({ id: "a", contentTime: "2026-11-10", location: "杭州" }),
        shot({ id: "b", contentTime: "2026-11-11", location: "杭州" }),
      ],
      { "杭州|2026-11-10": { excludedIds: ["b"] } },
    );
    expect(trips).toEqual([]);
  });

  it("手动待办按日期升序，无日期排最后", () => {
    const todos = buildOpenTodos([
      shot({ id: "late", contentTime: "2026-12-20", todoStatus: "open" }),
      shot({ id: "none", contentTime: null, todoStatus: "open" }),
      shot({ id: "early", contentTime: "2026-12-06", todoStatus: "open" }),
      shot({ id: "done", contentTime: "2026-12-07", todoStatus: "done" }),
    ]);
    expect(todos.map((item) => item.id)).toEqual(["early", "late", "none"]);
  });
});
