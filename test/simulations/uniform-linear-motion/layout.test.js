import { describe, it, expect } from "vitest";
import { computeLayout } from "../../../vite/simulations/uniform-linear-motion/ts/layout.js";

const NAV_HEIGHT = 60;

describe("computeLayout", () => {
  it.each([
    [1280, 800],
    [1920, 1080],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390]
  ])("%ix%i でキャンバスとグラフが画面内に重ならず収まる", (w, h) => {
    const { canvas, graph } = computeLayout(w, h, NAV_HEIGHT);

    for (const rect of [canvas, graph]) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(NAV_HEIGHT);
      expect(rect.width).toBeGreaterThan(0);
      expect(rect.height).toBeGreaterThan(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(w);
      // 下端のボタンの分を空ける
      expect(rect.y + rect.height).toBeLessThanOrEqual(h - 48);
    }
    const below = graph.y >= canvas.y + canvas.height;
    const right = graph.x >= canvas.x + canvas.width;
    expect(below || right).toBe(true);
  });

  it("高さが足りない横長の画面ではグラフを右に置く", () => {
    const { canvas, graph } = computeLayout(844, 390, NAV_HEIGHT);

    expect(graph.x).toBeGreaterThanOrEqual(canvas.x + canvas.width);
  });
});
