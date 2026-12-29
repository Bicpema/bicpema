import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  startDrag,
  updateDrag,
  stopDrag,
  onReset
} from "../../../vite/simulations/three-force-equilibrium/ts/element-function.js";
import {
  state,
  INIT_ANCHOR_A,
  INIT_RING,
  INIT_WEIGHT
} from "../../../vite/simulations/three-force-equilibrium/ts/state.js";

const s = /** @type {any} */ (state);

beforeEach(() => {
  s.weightInput = { value: vi.fn() };
  s.weightDisplay = { html: vi.fn() };
  onReset();
});

describe("startDrag / updateDrag", () => {
  it.each([
    ["anchorA", -500, -500, 20, 75],
    ["anchorA", 2000, 2000, 485, 240],
    ["anchorB", 2000, -500, 485, 75],
    ["ring", -500, -500, 30, 180],
    ["ring", 2000, 2000, 475, 400]
  ])("%s を (%s, %s) へ動かすと範囲内に制限する", (name, x, y, ex, ey) => {
    const target = s[name];
    startDrag(target.x, target.y);
    updateDrag(x, y);
    expect(state.dragging).toBe(name);
    expect(s[name]).toEqual({ x: ex, y: ey });
  });

  it("重なっている場合はリングを優先してつかむ", () => {
    s.anchorA = { ...s.ring };
    startDrag(s.ring.x, s.ring.y);
    expect(state.dragging).toBe("ring");
  });

  it("ドラッグ終了後は動かさない", () => {
    startDrag(s.ring.x, s.ring.y);
    stopDrag();
    updateDrag(100, 300);
    expect(state.ring).toEqual(INIT_RING);
  });
});

describe("onReset", () => {
  it("配置と重さを初期値に戻す", () => {
    s.anchorA = { x: 1, y: 1 };
    s.weight = 99;
    onReset();
    expect(state.anchorA).toEqual(INIT_ANCHOR_A);
    expect(state.weight).toBe(INIT_WEIGHT);
  });
});
