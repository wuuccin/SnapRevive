import { describe, expect, it } from "vitest";
import { DOC_TYPES, DOC_TYPE_KEYWORDS, normalizeDocType } from "./index";

describe("文档类型枚举", () => {
  it("固定为 8 类", () => {
    expect(DOC_TYPES).toHaveLength(8);
  });

  it("每个类型都有筛选关键词", () => {
    for (const t of DOC_TYPES) {
      expect(Array.isArray(DOC_TYPE_KEYWORDS[t])).toBe(true);
    }
  });

  it("非法类型回退为其他", () => {
    expect(normalizeDocType("发票")).toBe("其他");
    expect(normalizeDocType(null)).toBe("其他");
    expect(normalizeDocType("订单支付")).toBe("订单支付");
  });
});
