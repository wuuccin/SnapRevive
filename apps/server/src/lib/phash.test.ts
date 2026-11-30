import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { computePhash, hammingDistance, isDuplicate } from "./phash";

async function patternImage(kind: "vertical" | "horizontal"): Promise<Buffer> {
  const size = 64;
  const raw = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = kind === "vertical" ? x < size / 2 : true;
      const top = kind === "horizontal" ? y < size / 2 : true;
      const on = kind === "vertical" ? left : top;
      const offset = (y * size + x) * 3;
      const value = on ? 0 : 255;
      raw[offset] = value;
      raw[offset + 1] = value;
      raw[offset + 2] = value;
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
}

describe("感知哈希", () => {
  it("同一张图哈希相同，距离为 0", async () => {
    const buf = await patternImage("vertical");
    const a = await computePhash(buf);
    const b = await computePhash(buf);
    expect(a).toHaveLength(16);
    expect(hammingDistance(a, b)).toBe(0);
  });

  it("结构不同的图距离大于阈值", async () => {
    const a = await computePhash(await patternImage("vertical"));
    const b = await computePhash(await patternImage("horizontal"));
    expect(hammingDistance(a, b)).toBeGreaterThan(5);
    expect(isDuplicate(a, b)).toBe(false);
  });

  it("相同哈希判为重复", () => {
    expect(isDuplicate("0f0f0f0f0f0f0f0f", "0f0f0f0f0f0f0f0f")).toBe(true);
  });
});
