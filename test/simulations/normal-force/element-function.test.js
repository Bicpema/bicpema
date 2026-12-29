import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onStartClick,
  onStopClick,
  sortButtonAction1,
  sortButtonAction2,
  sortButtonAction3
} from "../../../vite/simulations/normal-force/ts/element-function.js";
import { state } from "../../../vite/simulations/normal-force/ts/state.js";

const s = /** @type {any} */ (state);

beforeEach(() => {
  s.startButton = { show: vi.fn(), hide: vi.fn() };
  s.stopButton = { show: vi.fn(), hide: vi.fn() };
  s.material = { sort: 1 };
  s.clickedCount = false;
});

describe("onStartClick / onStopClick", () => {
  it("再生状態を切り替える", () => {
    onStartClick();
    expect(state.clickedCount).toBe(true);
    onStopClick();
    expect(state.clickedCount).toBe(false);
    expect(s.startButton.show).toHaveBeenCalled();
  });
});

describe("表示パターンの切り替え", () => {
  it.each([
    [1, sortButtonAction1],
    [2, sortButtonAction2],
    [3, sortButtonAction3]
  ])("パターン%sを選ぶ", (sort, action) => {
    action();
    expect(s.material.sort).toBe(sort);
  });
});
