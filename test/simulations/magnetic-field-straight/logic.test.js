import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawSimulation } from "../../../vite/simulations/magnetic-field-straight/ts/logic.js";
import { state } from "../../../vite/simulations/magnetic-field-straight/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

const slider = { value: "2", min: "-4", max: "4" };
/** @type {Record<string, any>} */
let elements;

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  elements = {
    currentSlider: slider,
    fieldDirectionValue: { textContent: "" },
    bValueDisplay: { textContent: "" }
  };
  vi.stubGlobal("document", {
    getElementById: (/** @type {string} */ id) => elements[id] ?? null
  });
  state.t = 0;
  state.isRunning = false;
});

/**
 * 指定した電流で1フレーム描画する。
 * @param {string} current - 電流（A）
 */
function draw(current) {
  slider.value = current;
  const p = recorderP5();
  drawSimulation(p);
  return p;
}

/**
 * 磁力線ごとの線の太さ
 * @param {any} p - p5のモック
 * @returns {number[]}
 */
const weights = (p) =>
  p.argsOf("strokeWeight").map((/** @type {number[]} */ a) => a[0]);

describe("直線電流のまわりの磁場", () => {
  it.each([
    ["2", "反時計回り", "0.0400"],
    ["-4", "時計回り", "0.0800"],
    ["0", "なし（I=0）", "0.0000"]
  ])("電流 %s A の向きと強さを表示する", (current, direction, strength) => {
    // パネルは電流が変わったときに更新する
    draw("1");
    draw(current);

    expect(elements.fieldDirectionValue.textContent).toBe(direction);
    expect(elements.bValueDisplay.textContent).toBe(strength);
  });

  it("電流から遠い磁力線ほど細く描く", () => {
    const lines = weights(draw("4"));

    expect(lines).toHaveLength(8);
    expect(lines).toEqual([...lines].sort((a, b) => b - a));
    expect(lines[0]).toBeCloseTo(5);
  });

  it("電流が大きいほど磁力線を太く描く", () => {
    const strong = weights(draw("3"));
    const weak = weights(draw("1"));

    expect(strong[0]).toBeGreaterThan(weak[0]);
  });

  it("電流が0なら磁力線も電流の矢印も描かない", () => {
    const p = draw("0");

    expect(weights(p)).toEqual([]);
    expect(p.argsOf("cone")).toEqual([]);
  });

  it("再生中だけ時刻を進める", () => {
    draw("1");
    expect(state.t).toBe(0);

    state.isRunning = true;
    draw("-1");
    expect(state.t).toBe(1);
  });
});
