import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/normal-force/ts/logic.js";
import { state } from "../../../vite/simulations/normal-force/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

/** @type {any} */
let material;

beforeEach(() => {
  material = { materialX: 100, materialY: 0, _draw: vi.fn() };
  Object.assign(state, {
    material,
    slopeAngle: 30,
    weight: 8,
    groundHeight: 500,
    referencePoint: 100,
    slopeWidth: 600,
    materialHeight: 40,
    clickedCount: false,
    count: 0
  });
});

describe("斜面上の物体", () => {
  it("物体は斜面の直線上に置かれ、質量が反映される", () => {
    drawSimulation(recorderP5({ width: 840 }));

    // 斜面の右端(x=700)から左へ600px進んだ位置の高さ
    expect(material.materialY).toBeCloseTo(500 - 600 * Math.tan(Math.PI / 6));
    expect(material.materialWeight).toBe(8);
  });

  it("再生中だけ時間を進める", () => {
    drawSimulation(recorderP5());
    expect(state.count).toBe(0);

    state.clickedCount = true;
    drawSimulation(recorderP5());
    expect(state.count).toBe(1);
  });

  it("斜面の角度を表示する", () => {
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toEqual(["30.0"]);
  });
});
