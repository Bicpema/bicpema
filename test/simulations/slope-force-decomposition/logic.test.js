import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawInfoPanel as panel } from "@bicpema/lib/components/info-panel.js";
import { drawSlopeScene } from "../../../vite/simulations/slope-force-decomposition/ts/logic.js";
import { state } from "../../../vite/simulations/slope-force-decomposition/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/ground.js", () => ({ drawGround: vi.fn() }));
vi.mock("@bicpema/lib/components/info-panel.js", () => ({
  drawInfoPanel: vi.fn(),
  INFO_PANEL_STYLE: { margin: 10 }
}));
vi.mock("@bicpema/lib/components/angle-arc.js", () => ({
  drawAngleArc: vi.fn()
}));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
  state.slopeAngle = 30;
  state.mass = 10;
  state.groundImg = null;
});

describe("斜面上の重力の分解", () => {
  it("2つの分力は直交し、和が重力になる", () => {
    drawSlopeScene(recorderP5());

    const [perp, par, grav] = vi
      .mocked(drawArrow)
      .mock.calls.map(([, x1, y1, x2, y2]) => [x2 - x1, y2 - y1]);
    expect(perp[0] * par[0] + perp[1] * par[1]).toBeCloseTo(0);
    expect(perp[0] + par[0]).toBeCloseTo(grav[0]);
    expect(perp[1] + par[1]).toBeCloseTo(grav[1]);
    expect(grav[0]).toBeCloseTo(0);
  });

  it("30°では斜面方向の成分が重力の半分になる", () => {
    drawSlopeScene(recorderP5());

    const [mg, par, perp] = vi
      .mocked(panel)
      .mock.calls[0][1].map((r) => Number(r.value));
    expect(mg).toBeCloseTo(98, 0);
    expect(par).toBeCloseTo(mg / 2, 0);
    expect(perp).toBeCloseTo((mg * Math.sqrt(3)) / 2, 0);
  });

  it("水平面では斜面方向成分のラベルを表示しない", () => {
    state.slopeAngle = 0;
    const p = recorderP5();

    drawSlopeScene(p);

    expect(p.texts()).toContain("mg cosθ");
    expect(p.texts()).not.toContain("mg sinθ");
    expect(p.texts()).toContain("θ=0°");
  });

  it("地面の画像があれば画像で斜面を描く", () => {
    state.groundImg = /** @type {any} */ ({ width: 10 });

    drawSlopeScene(recorderP5());

    expect(drawGround).toHaveBeenCalledOnce();
  });
});
