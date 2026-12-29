import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onPlayPause,
  onReset,
  onAccelerationInput
} from "../../../vite/simulations/train-acceleration/ts/element-function.js";
import { state } from "../../../vite/simulations/train-acceleration/ts/state.js";

vi.mock("../../../vite/simulations/train-acceleration/ts/graph.js", () => ({
  resetGraph: vi.fn()
}));

const s = /** @type {any} */ (state);

const elements = {
  playPauseButton: { textContent: "" },
  accelerationValue: { textContent: "" },
  accelerationInput: { value: "" }
};

beforeEach(() => {
  vi.stubGlobal("HTMLInputElement", Object);
  vi.stubGlobal("document", {
    /** @param {keyof typeof elements} id */
    getElementById: (id) => elements[id]
  });
  s.isPlaying = false;
  s.stepCount = 0;
  s.acceleration = 2;
  s.vtData = [{ x: 1, y: 1 }];
});

describe("onPlayPause", () => {
  it("経過がある状態で止めると「再開」になる", () => {
    onPlayPause();
    s.stepCount = 10;
    onPlayPause();
    expect(state.isPlaying).toBe(false);
    expect(elements.playPauseButton.textContent).toBe("▶ 再開");
  });
});

describe("onReset", () => {
  it("経過とグラフを消して停止し、加速度は保つ", () => {
    s.isPlaying = true;
    s.stepCount = 10;
    s.acceleration = -3;
    onReset();
    expect(state.isPlaying).toBe(false);
    expect(state.stepCount).toBe(0);
    expect(state.vtData).toHaveLength(0);
    expect(state.acceleration).toBe(-3);
  });
});

describe("onAccelerationInput", () => {
  it("入力値を加速度と表示に反映する", () => {
    elements.accelerationInput.value = "-3";
    onAccelerationInput();
    expect(state.acceleration).toBe(-3);
    expect(elements.accelerationValue.textContent).toBe("-3.0");
  });

  it("数値でない入力は無視する", () => {
    elements.accelerationInput.value = "";
    onAccelerationInput();
    expect(state.acceleration).toBe(2);
  });
});
