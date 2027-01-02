import { describe, expect, it } from "vitest";
import {
  calculateBrightness,
  formatValue,
  pointOnWire
} from "../../../vite/simulations/direct-and-alternating-current/ts/draw.js";
import { CIRCUIT } from "../../../vite/simulations/direct-and-alternating-current/ts/constants.js";
import { calculateGraphLayout } from "../../../vite/simulations/direct-and-alternating-current/ts/graph.js";

const { left, right, top, bottom } = CIRCUIT;
const width = right - left;
const height = bottom - top;

describe("pointOnWire", () => {
  it.each([
    [0, left, top],
    [width, right, top],
    [width + height, right, bottom],
    [2 * width + height, left, bottom],
    [2 * (width + height), left, top],
    [-height, left, bottom]
  ])("距離%fは(%f, %f)になる", (distance, x, y) => {
    expect(pointOnWire(distance)).toEqual({ x, y });
  });
});

describe("calculateBrightness", () => {
  it("電流がなければ消え、設定の範囲で最大の電力のとき1になる", () => {
    expect(calculateBrightness(0, 5, "bulb")).toBe(0);
    expect(calculateBrightness(2, 5, "bulb")).toBeCloseTo(1);
    expect(calculateBrightness(1.6, 5, "led")).toBeCloseTo(1);
  });

  it("豆電球は、電流の向きによらず同じ明るさになる", () => {
    expect(calculateBrightness(-1, 10, "bulb")).toBe(
      calculateBrightness(1, 10, "bulb")
    );
  });
});

it.each([
  [-0.04, 1, "0.0"],
  [-0.06, 1, "-0.1"],
  [1.234, 2, "1.23"]
])("%fを小数点以下%i桁で表すと%sになる", (value, digits, expected) => {
  expect(formatValue(value, digits)).toBe(expected);
});

describe("calculateGraphLayout", () => {
  it("横長の画面では、左右に並べる", () => {
    const { rects, isStacked } = calculateGraphLayout(1280, 720);
    expect(isStacked).toBe(false);
    expect(rects[0].y).toBe(rects[1].y);
    expect(rects[0].x + rects[0].width).toBeLessThan(rects[1].x);
  });

  it("縦長の画面では、画面の下端までに縦に並べる", () => {
    const { rects, isStacked } = calculateGraphLayout(375, 607);
    expect(isStacked).toBe(true);
    expect(rects[1].y).toBeCloseTo(rects[0].y + rects[0].height);
    expect((rects[1].y + rects[1].height) * 0.375).toBeLessThan(607);
  });
});
