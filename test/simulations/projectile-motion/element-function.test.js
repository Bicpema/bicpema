import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onStartClick,
  onStopClick,
  onResetButtonClick
} from "../../../vite/simulations/projectile-motion/ts/element-function.js";
import { state } from "../../../vite/simulations/projectile-motion/ts/state.js";

vi.mock("../../../vite/simulations/projectile-motion/ts/logic.js", () => ({
  resetSimulationState: vi.fn()
}));

const s = /** @type {any} */ (state);

/** html() / show() / hide() を持つ操作部品のモック */
function mockButton() {
  return { html: vi.fn(), show: vi.fn(), hide: vi.fn() };
}

beforeEach(() => {
  s.startButton = mockButton();
  s.stopButton = mockButton();
  s.clickedCount = false;
  s.resetCount = true;
});

describe("開始・停止・リセット", () => {
  it("開始すると再生状態になり、停止ボタンに入れ替わる", () => {
    onStartClick();
    expect(state.clickedCount).toBe(true);
    expect(state.resetCount).toBe(false);
    expect(s.stopButton.show).toHaveBeenCalled();
  });

  it("停止しても、リセット直後の状態には戻らない", () => {
    onStartClick();
    onStopClick();
    expect(state.clickedCount).toBe(false);
    expect(state.resetCount).toBe(false);
  });

  it("リセットすると停止し、リセット直後の状態になる", () => {
    onStartClick();
    onResetButtonClick(/** @type {any} */ ({}));
    expect(state.clickedCount).toBe(false);
    expect(state.resetCount).toBe(true);
  });
});
