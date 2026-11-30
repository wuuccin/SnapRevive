import { describe, expect, it } from "vitest";
import { extractJsonBlock, parseShotFields } from "./modelJson";

describe("模型输出解析", () => {
  it("能从代码块中提取 JSON", () => {
    const raw = '好的，结果如下：\n```json\n{"title":"测试"}\n```\n完毕';
    expect(extractJsonBlock(raw)).toEqual({ title: "测试" });
  });

  it("纯 JSON 直接解析", () => {
    expect(extractJsonBlock('{"a":1}')).toEqual({ a: 1 });
  });

  it("非 JSON 返回 null", () => {
    expect(extractJsonBlock("没有结构化内容")).toBeNull();
  });

  it("缺失字段补默认值", () => {
    const parsed = parseShotFields('{"title":"交材料"}');
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.title).toBe("交材料");
      expect(parsed.value.summary).toBe("");
      expect(parsed.value.docType).toBe("其他");
      expect(parsed.value.entities).toEqual([]);
      expect(parsed.value.tags).toEqual([]);
    }
  });

  it("非法分类回退为其他", () => {
    const parsed = parseShotFields('{"doc_type":"发票"}');
    expect(parsed.ok && parsed.value.docType).toBe("其他");
  });

  it("非法时间置空", () => {
    const parsed = parseShotFields('{"content_time":"下周三"}');
    expect(parsed.ok && parsed.value.contentTime).toBeNull();
  });

  it("实体结构不合法时过滤", () => {
    const parsed = parseShotFields('{"entities":[{"type":"person","value":"张三"},{"bad":1}]}');
    expect(parsed.ok && parsed.value.entities).toEqual([{ type: "person", value: "张三" }]);
  });
});
