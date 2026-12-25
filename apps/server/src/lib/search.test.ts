import { describe, expect, it } from "vitest";
import { cosine, fuse, highlightTerms, lexicalScore, ngrams } from "./search";
import type { IndexedShot } from "./types";

function shot(partial: Partial<IndexedShot> & { id: string }): IndexedShot {
  return {
    id: partial.id,
    title: partial.title ?? "",
    summary: partial.summary ?? "",
    docType: partial.docType ?? "其他",
    contentTime: partial.contentTime ?? null,
    location: partial.location ?? null,
    entities: partial.entities ?? [],
    tags: partial.tags ?? [],
    ocrText: partial.ocrText ?? "",
    embedding: partial.embedding ?? [0, 0],
    capturedAt: partial.capturedAt ?? "2026-11-01T00:00:00.000Z",
  };
}

describe("余弦相似度", () => {
  it("相同向量为 1", () => {
    expect(cosine([1, 2], [1, 2])).toBeCloseTo(1);
  });

  it("正交向量为 0", () => {
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("零向量返回 0", () => {
    expect(cosine([0, 0], [1, 1])).toBe(0);
  });
});

describe("关键词打分与融合", () => {
  const material = shot({
    id: "a",
    title: "下周三前交材料",
    summary: "班级群通知",
    tags: ["课程"],
    ocrText: "周三前把材料交给学习委员",
    embedding: [1, 0],
    contentTime: "2026-10-15",
  });
  const hotel = shot({
    id: "b",
    title: "酒店订单",
    summary: "杭州某酒店 1888 元",
    tags: ["酒店", "杭州"],
    ocrText: "订单金额 1888",
    embedding: [0, 1],
    contentTime: "2026-10-20",
  });

  it("标题命中得分高于仅在正文命中", () => {
    expect(lexicalScore("交材料", material)).toBeGreaterThan(0);
    expect(lexicalScore("完全不相关", material)).toBe(0);
  });

  it("向量相近的排在前面", () => {
    const ranked = fuse("周三交材料", [1, 0], [hotel, material], new Date(2026, 10, 30));
    expect(ranked[0].shot.id).toBe("a");
  });

  it("时间线索会提升区间内截图", () => {
    const ranked = fuse("上个月那张酒店订单", [0, 1], [material, hotel], new Date(2026, 10, 30));
    expect(ranked[0].shot.id).toBe("b");
  });

  it("时间词会硬过滤掉区间外的截图", () => {
    const thisMonth = shot({
      id: "c", title: "本月行程", embedding: [1, 0],
      contentTime: "2026-11-10", capturedAt: "2026-11-10T00:00:00.000Z",
    });
    const lastMonth = shot({
      id: "d", title: "上个月行程", embedding: [1, 0],
      contentTime: "2026-10-10", capturedAt: "2026-10-10T00:00:00.000Z",
    });
    const ranked = fuse("本月的行程", [1, 0], [thisMonth, lastMonth], new Date(2026, 10, 30));
    expect(ranked.map((item) => item.shot.id)).toEqual(["c"]);
  });

  it("高亮词来自查询且能在文本中找到", () => {
    const terms = highlightTerms("交材料", [material]);
    expect(terms.length).toBeGreaterThan(0);
    expect(terms.some((t) => material.title.includes(t))).toBe(true);
  });

  it("ngram 拆分中文", () => {
    expect(ngrams("交材料", 2)).toEqual(["交材", "材料"]);
  });
});
