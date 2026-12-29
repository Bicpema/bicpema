import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onReset,
  onPlayPause,
  updateBoatSpeedLabel
} from "../../../vite/simulations/velocity-composition/ts/element-function.js";
import { state } from "../../../vite/simulations/velocity-composition/ts/state.js";

const s = /** @type {any} */ (state);

/** html() / show() / hide() を持つ操作部品のモック */
function mockButton() {
  return { html: vi.fn(), show: vi.fn(), hide: vi.fn() };
}

beforeEach(() => {
  s.boat = { isMoving: false, reset: vi.fn() };
  s.playPauseButton = mockButton();
  s.boatSpeedValue = mockButton();
  s.boatSpeedInput = { value: () => "-2" };
  s.riverSpeedInput = { value: () => "3" };
});

describe("updateBoatSpeedLabel", () => {
  it.each([
    [0.04, "0.0 m/s（停止）"],
    [-0.04, "0.0 m/s（停止）"],
    [0.05, "0.1 m/s ← 下流"],
    [-2, "2.0 m/s → 上流"]
  ])("%s は '%s' と表示する", (value, label) => {
    updateBoatSpeedLabel(value);
    expect(s.boatSpeedValue.html).toHaveBeenCalledWith(label);
  });
});

describe("onPlayPause / onReset", () => {
  it("再生と一時停止を切り替える", () => {
    onPlayPause();
    expect(s.boat.isMoving).toBe(true);
    onPlayPause();
    expect(s.boat.isMoving).toBe(false);
  });

  it("入力欄の船と川の速度でリセットする", () => {
    onReset();
    expect(s.boat.reset).toHaveBeenCalledWith(-2, 3);
  });
});
