import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onQRadioChange,
  onResetButtonClick
} from "../../../vite/simulations/first-law-of-thermodynamics/ts/element-function.js";
import { state } from "../../../vite/simulations/first-law-of-thermodynamics/ts/state.js";

/** ラジオボタンの選択値 */
const radios = vi.hoisted(() => new Map());

vi.mock("@bicpema/lib/utils/dom.js", () => ({
  getCheckedRadioValue: (/** @type {string} */ name) =>
    radios.get(name) ?? null,
  setCheckedRadioByValue: (
    /** @type {string} */ name,
    /** @type {string} */ value
  ) => radios.set(name, value)
}));

/**
 * 熱量の選択肢を選ぶ。
 * @param {number} step - 選択肢の番号
 */
function select(step) {
  radios.set("qValue", String(step));
  onQRadioChange();
}

beforeEach(() => onResetButtonClick());

describe("onQRadioChange", () => {
  it.each([0, 1, 2, 3, 4, 5])(
    "選択肢%sの熱量・仕事・内部エネルギー変化と温度を反映する",
    (step) => {
      select(step);

      expect(state.step).toBe(step);
      // 画面では「nQ」「nΔT」の形で表示するため、各状態量は選択肢の番号になる
      expect([state.Q, state.W, state.dU]).toEqual([step, step, step]);
      expect(state.T).toBeCloseTo(state.T0 + step * 0.3);
    }
  );

  it("最大の熱量を選んだ後に小さい値へ戻すと、小さい値を直接選んだ状態になる", () => {
    select(1);
    const direct = [state.Q, state.W, state.T, state.pistonX_target];
    select(5);
    select(1);

    expect([state.Q, state.W, state.T, state.pistonX_target]).toEqual(direct);
  });
});

describe("onResetButtonClick", () => {
  it("熱量・状態量・選択肢を初期値に戻す", () => {
    select(5);
    onResetButtonClick();

    expect([state.Q, state.W, state.dU]).toEqual([0, 0, 0]);
    expect(state.T).toBe(state.T0);
    expect(radios.get("qValue")).toBe("0");
  });
});
