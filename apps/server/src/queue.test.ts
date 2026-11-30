import { describe, expect, it } from "vitest";
import { createQueue } from "./queue";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("并发队列", () => {
  it("并发不超过上限", async () => {
    let active = 0;
    let peak = 0;
    const queue = createQueue(async () => {
      active++;
      peak = Math.max(peak, active);
      await sleep(20);
      active--;
    }, 2);

    for (let i = 0; i < 6; i++) queue.push(i);
    await sleep(120);
    expect(peak).toBeLessThanOrEqual(2);
    expect(peak).toBeGreaterThan(0);
  });

  it("单个任务失败不阻塞后续任务", async () => {
    const done: number[] = [];
    const queue = createQueue(async (item: number) => {
      if (item === 1) throw new Error("boom");
      done.push(item);
    }, 1);

    queue.push(1);
    queue.push(2);
    queue.push(3);
    await sleep(60);
    expect(done).toEqual([2, 3]);
  });
});
