import { describe, expect, it } from "vitest";
import { parseTimeHint } from "./timeHint";

const now = new Date(2026, 10, 30); // 2026-11-30 本地时间

describe("中文时间线索", () => {
  it("上个月", () => {
    expect(parseTimeHint("上个月那张截图", now)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });

  it("昨天", () => {
    expect(parseTimeHint("昨天存的", now)).toEqual({ from: "2026-11-29", to: "2026-11-29" });
  });

  it("今天", () => {
    expect(parseTimeHint("今天的通知", now)).toEqual({ from: "2026-11-30", to: "2026-11-30" });
  });

  it("没有时间线索返回 null", () => {
    expect(parseTimeHint("那个很贵的酒店订单", now)).toBeNull();
  });
});
