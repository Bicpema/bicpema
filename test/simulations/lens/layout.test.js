import { describe, it, expect } from "vitest";
import {
  computeLayout,
  clampTextX
} from "../../../vite/simulations/lens/ts/layout.js";

describe("computeLayout", () => {
  it("デスクトップ幅ではキャンバスの大きさに比例した寸法になる", () => {
    const layout = computeLayout(1200, 640);

    expect(layout.isCompact).toBe(false);
    expect(layout.textSize).toBe(16);
    expect(layout.objectHeight).toBe(80);
    expect(layout.gridHeight).toBe(160);
    expect(layout.lensHeight).toBe(175);
  });

  it("モバイル幅では文字を大きくし、拡大表示を方眼より上に置く", () => {
    const layout = computeLayout(375, 607);

    expect(layout.isCompact).toBe(true);
    expect(layout.textSize).toBe(11);
    expect(layout.gridHeight).toBe(2 * layout.objectHeight);
    // 拡大表示の枠の下端（previewY + lensHeight / 2）が方眼の上端より上にある
    expect(layout.previewY + layout.lensHeight / 2).toBeLessThan(
      607 / 2 - layout.gridHeight
    );
  });
});

describe("clampTextX", () => {
  it("キャンバス内に収まる文字列の位置は変えない", () => {
    expect(clampTextX(200, 100, 375)).toBe(200);
  });

  it("左右にはみ出す文字列を内側に寄せる", () => {
    expect(clampTextX(10, 100, 375)).toBe(52);
    expect(clampTextX(370, 100, 375)).toBe(323);
  });
});
