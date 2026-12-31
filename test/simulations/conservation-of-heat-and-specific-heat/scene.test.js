import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawCalorimeter } from "@bicpema/lib/components/calorimeter.js";
import { updateTemperatureGraph } from "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/graph.js";
import { drawSimulation } from "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/logic.js";
import { state } from "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

/** ラジオボタンの選択値 */
const radios = vi.hoisted(() => new Map());

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/utils/dom.js", () => ({
  getCheckedRadioValue: (/** @type {string} */ name) => radios.get(name) ?? null
}));
vi.mock("@bicpema/lib/components/calorimeter.js", () => ({
  drawCalorimeter: vi.fn()
}));
vi.mock(
  "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/graph.js",
  () => ({ updateTemperatureGraph: vi.fn() })
);

beforeEach(() => {
  vi.clearAllMocks();
  radios.clear();
  /** @type {any} */ (state).boxImg = { width: 100, height: 100 };
  state.t = 5;
});

/** 1フレーム描画する */
function draw() {
  const p = recorderP5({
    drawingContext: {
      createRadialGradient: () => ({ addColorStop: () => undefined })
    }
  });
  drawSimulation(p);
  return p;
}

describe("接触前後の表示", () => {
  it("接触前は時間と温度を初期値に戻し、条件を表示する", () => {
    const p = draw();

    expect(state.t).toBe(0);
    expect(state.Thot).toBe(state.Thot0);
    expect(state.Tcold).toBe(state.Tcold0);
    expect(p.texts()).toEqual(
      expect.arrayContaining(["物質A(95℃)", "水(15℃), 150 g"])
    );
    expect(vi.mocked(updateTemperatureGraph).mock.lastCall?.[0]).toBe(false);
  });

  it("接触後は金属球を容器の中へ移して温度を変化させる", () => {
    draw();
    const before = draw().argsOf("ellipse")[0][0];
    radios.set("contact", "0");

    const p = draw();

    expect(p.argsOf("ellipse")[0][0]).toBeGreaterThan(before);
    expect(state.Thot).toBeLessThan(state.Thot0);
    expect(state.Tcold).toBeGreaterThan(state.Tcold0);
    expect(drawCalorimeter).toHaveBeenCalledTimes(3);
    expect(vi.mocked(updateTemperatureGraph).mock.lastCall?.[0]).toBe(true);
  });

  it.each([
    ["0", 50],
    ["1", 30]
  ])("質量の選択%sに応じて球の大きさを変える", (mass, radius) => {
    radios.set("massA", mass);

    for (const material of ["0", "1", "2", "3", "4"]) {
      radios.set("materialA", material);
      expect(draw().argsOf("ellipse")[0][2]).toBe(radius * 2);
    }
  });
});
