import { beforeEach, describe, expect, it } from "vitest";
import { state } from "../../../vite/simulations/p-s-time/ts/state.js";
import {
  clampPosition,
  dragStation,
  endDrag,
  findStation,
  getDistances,
  startDrag
} from "../../../vite/simulations/p-s-time/ts/station.js";

beforeEach(() => {
  state.stations = [
    { x: 60, depth: 0 },
    { x: 70, depth: 0 },
    { x: 20, depth: 10 }
  ];
  state.selectedIndex = 0;
  state.draggingIndex = null;
});

it("震源（x=20、深さ30）からの直線距離を返す", () => {
  const [a, , c] = getDistances();
  expect(a).toBeCloseTo(50);
  expect(c).toBeCloseTo(20);
});

describe("clampPosition", () => {
  it.each([
    [
      { x: -5, depth: 20 },
      { x: 0, depth: 20 }
    ],
    [
      { x: 250, depth: 80 },
      { x: 200, depth: 50 }
    ],
    [
      { x: 100, depth: -10 },
      { x: 100, depth: 0 }
    ],
    [
      { x: 100, depth: 3.9 },
      { x: 100, depth: 0 }
    ],
    [
      { x: 100, depth: 4 },
      { x: 100, depth: 4 }
    ]
  ])("%oは%oになる", (position, expected) => {
    expect(clampPosition(position)).toEqual(expected);
  });
});

describe("findStation", () => {
  it("範囲内で最も近い観測点を返す", () => {
    expect(findStation({ x: 66, depth: 0 }, 8)).toBe(1);
    expect(findStation({ x: 64, depth: 0 }, 8)).toBe(0);
  });

  it("範囲内になければnullを返す", () => {
    expect(findStation({ x: 120, depth: 0 }, 8)).toBeNull();
  });
});

describe("ドラッグ", () => {
  it("つかんだ観測点だけを動かす", () => {
    expect(startDrag({ x: 70, depth: 1 }, 8)).toBe(true);
    expect(state.selectedIndex).toBe(1);
    expect(dragStation({ x: 100, depth: 25 })).toBe(true);
    expect(state.stations[1]).toEqual({ x: 100, depth: 25 });
    expect(state.stations[0]).toEqual({ x: 60, depth: 0 });
  });

  it("離した後は動かさず、選択は残す", () => {
    startDrag({ x: 70, depth: 0 }, 8);
    endDrag();
    expect(dragStation({ x: 100, depth: 25 })).toBe(false);
    expect(state.stations[1]).toEqual({ x: 70, depth: 0 });
    expect(state.selectedIndex).toBe(1);
  });

  it("観測点のない場所では始まらない", () => {
    expect(startDrag({ x: 150, depth: 40 }, 8)).toBe(false);
    expect(dragStation({ x: 100, depth: 25 })).toBe(false);
  });
});
