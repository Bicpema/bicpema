import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawSimulation } from "../../../vite/simulations/half-life/ts/logic.js";
import { state } from "../../../vite/simulations/half-life/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("../../../vite/simulations/half-life/ts/graph.js", () => ({
  updateDecayGraph: vi.fn()
}));
vi.mock("@bicpema/lib/components/atom-diagram.js", () => ({
  drawAtomDiagram: vi.fn()
}));

beforeEach(() => {
  Object.assign(state, {
    isRunning: false,
    img: { width: 100, height: 100 },
    maxYears: 100000,
    n: 4,
    N0: 16,
    atoms: Array.from({ length: 16 }, (_, i) => (i + 0.5) / 16)
  });
});

describe("原子の数の表示", () => {
  it.each([
    [8, "ヨウ素131", "キセノン131"],
    [5730, "炭素14", "窒素14"],
    [30, "セシウム137", "バリウム137"]
  ])(
    "半減期%iが経過すると、崩壊前後の原子が半分ずつになる",
    (halfLife, parent, daughter) => {
      state.halfLife = halfLife;
      state.currentTime = halfLife;
      const p = recorderP5();

      drawSimulation(p);

      expect(state.count).toBe(8);
      expect(p.texts()).toEqual(
        expect.arrayContaining([parent, daughter, "16個"])
      );
      expect(
        p.texts().filter((/** @type {string} */ t) => t === "8個")
      ).toHaveLength(2);
    }
  );

  it("半減期の2倍が経過すると、崩壊前の原子は4分の1になる", () => {
    state.halfLife = 30;
    state.currentTime = 60;
    const p = recorderP5();

    drawSimulation(p);

    // countは崩壊後の原子の数。画像の左が崩壊前、右が崩壊後の個数
    expect(state.count).toBe(12);
    const counts = p
      .argsOf("text")
      .filter((/** @type {any[]} */ a) => a[2] === 195);
    expect(counts.map((/** @type {any[]} */ a) => a[0])).toEqual([
      "4個",
      "12個"
    ]);
  });
});
