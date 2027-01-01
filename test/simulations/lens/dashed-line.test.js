import { describe, it, expect } from "vitest";
import { clipToCanvas } from "../../../vite/simulations/lens/ts/dashed-line.js";

describe("clipToCanvas", () => {
  it("キャンバスに収まる線はそのまま返す", () => {
    expect(clipToCanvas([10, 20], [90, 80], 100, 100)).toEqual([
      [10, 20],
      [90, 80]
    ]);
  });

  it("はみ出した両端を、傾きを変えずに境界で切る", () => {
    expect(clipToCanvas([-50, 0], [150, 100], 100, 100)).toEqual([
      [0, 25],
      [100, 75]
    ]);
  });

  it("極端に長い線も、キャンバス内の端点の近くを正しく残す", () => {
    const clipped = clipToCanvas([10, -1e18], [60, 50], 100, 100);

    expect(clipped?.[0][0]).toBeCloseTo(60);
    expect(clipped?.[0][1]).toBe(0);
    expect(clipped?.[1]).toEqual([60, 50]);
  });

  it.each([
    ["左", [-20, 10], [-10, 90]],
    ["右", [110, 10], [120, 90]],
    ["上", [10, -20], [90, -10]],
    ["下", [10, 110], [90, 120]],
    ["角の外側", [-60, 50], [50, -60]]
  ])("キャンバスの%sにある線は描画しない", (_name, from, to) => {
    expect(
      clipToCanvas(
        /** @type {[number, number]} */ (from),
        /** @type {[number, number]} */ (to),
        100,
        100
      )
    ).toBeNull();
  });
});
