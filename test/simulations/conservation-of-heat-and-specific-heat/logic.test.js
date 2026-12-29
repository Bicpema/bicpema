import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/logic.js";
import { state } from "../../../vite/simulations/conservation-of-heat-and-specific-heat/ts/state.js";

/** ラジオボタンの選択値 */
const radios = vi.hoisted(() => new Map());

vi.mock("@bicpema/lib/utils/dom.js", () => ({
  getCheckedRadioValue: (/** @type {string} */ name) => radios.get(name) ?? null
}));

/**
 * 指定した値以外の呼び出しを何もしない関数にしたp5のモック
 * @param {Record<string, any>} values - 使う値と関数
 */
function mockP(values) {
  return /** @type {any} */ (
    new Proxy(values, {
      get: (target, key) =>
        key in target ? target[String(key)] : () => undefined
    })
  );
}

const p = mockP({
  width: 1000,
  height: 600,
  drawingContext: {
    createRadialGradient: () => ({ addColorStop: () => undefined }),
    setLineDash: () => undefined
  }
});

beforeEach(() => {
  /** @type {any} */ (state).boxImg = { width: 100, height: 100 };
  radios.clear();
  radios.set("contact", "0");
  state.t = 0;
});

describe("物質と質量の選択", () => {
  const cases = [0, 1, 2, 3].flatMap((material) =>
    [0, 1].map((mass) => [material, mass])
  );

  it.each(cases)(
    "物質%s・質量%sでは熱容量が比熱と質量の積になり、平衡温度は2物体の間になる",
    (material, mass) => {
      radios.set("materialA", String(material));
      radios.set("massA", String(mass));

      drawSimulation(p);

      const s = /** @type {any} */ (state);
      const specificHeat = [s.c_Al, s.c_Fe, s.c_Cu, s.c_Ag][material];
      expect(state.C_hot).toBeCloseTo(specificHeat * s.m_now);
      expect(state.Teq).toBeGreaterThan(state.Tcold0);
      expect(state.Teq).toBeLessThan(state.Thot0);
    }
  );

  it("質量が大きい方が熱容量が大きい", () => {
    radios.set("massA", "0");
    drawSimulation(p);
    const heavy = state.C_hot;
    radios.set("massA", "1");
    drawSimulation(p);

    expect(heavy).toBeGreaterThan(state.C_hot);
  });
});
