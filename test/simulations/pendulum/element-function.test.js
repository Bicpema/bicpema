import { describe, it, expect, beforeEach } from "vitest";
import {
  onInputChange,
  onStartClick,
  onStopClick,
  onGridClick
} from "../../../vite/simulations/pendulum/ts/element-function.js";
import { state } from "../../../vite/simulations/pendulum/ts/state.js";

const s = /** @type {any} */ (state);

/**
 * value() で値を返す入力欄のモック
 * @param {string} value - 入力値
 */
function input(value) {
  return { value: () => value };
}

beforeEach(() => {
  s.leftPendulum = { theta0: 10, stringLength: 500 };
  s.rightPendulum = { theta0: 20, stringLength: 500 };
  s.leftAngleInput = input("30");
  s.leftLengthInput = input("8");
  s.rightAngleInput = input("");
  s.rightLengthInput = input("0");
  s.count = 100;
  s.clickedCount = true;
});

describe("onInputChange", () => {
  it("入力値を反映し、時間を0に戻して停止する", () => {
    onInputChange();
    expect(s.leftPendulum).toEqual({ theta0: 30, stringLength: 400 });
    expect(state.count).toBe(0);
    expect(state.clickedCount).toBe(false);
  });

  it("空欄の角度と0以下の長さは反映しない", () => {
    onInputChange();
    expect(s.rightPendulum).toEqual({ theta0: 20, stringLength: 500 });
  });
});

describe("ボタン操作", () => {
  it("開始・停止・グリッドの状態を切り替える", () => {
    s.gridIs = false;
    onStartClick();
    expect(state.clickedCount).toBe(true);
    onStopClick();
    expect(state.clickedCount).toBe(false);
    onGridClick();
    expect(state.gridIs).toBe(true);
  });
});
