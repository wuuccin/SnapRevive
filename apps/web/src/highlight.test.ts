import { describe, expect, it } from "vitest";
import { splitByTerms } from "./highlight";

describe("高亮切分", () => {
  it("命中词被标记", () => {
    expect(splitByTerms("下周三前提交材料", ["周三", "材料"])).toEqual([
      { text: "下", hit: false },
      { text: "周三", hit: true },
      { text: "前提交", hit: false },
      { text: "材料", hit: true },
    ]);
  });

  it("没有命中词时原样返回", () => {
    expect(splitByTerms("普通文本", [])).toEqual([{ text: "普通文本", hit: false }]);
  });

  it("特殊字符不会破坏正则", () => {
    expect(splitByTerms("a+b", ["+"])).toEqual([
      { text: "a", hit: false },
      { text: "+", hit: true },
      { text: "b", hit: false },
    ]);
  });
});
