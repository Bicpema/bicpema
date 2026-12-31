import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawInfoPanel as panel } from "@bicpema/lib/components/info-panel.js";
import { drawXYScene } from "../../../vite/simulations/force-decomposition/ts/logic.js";
import { state } from "../../../vite/simulations/force-decomposition/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/info-panel.js", () => ({
  drawInfoPanel: vi.fn(),
  INFO_PANEL_STYLE: { margin: 10 }
}));
vi.mock("@bicpema/lib/components/axes.js", () => ({ drawAxes: vi.fn() }));
vi.mock("@bicpema/lib/components/grid.js", () => ({ drawGrid: vi.fn() }));
vi.mock("@bicpema/lib/components/angle-arc.js", () => ({
  drawAngleArc: vi.fn()
}));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
});

/** 矢印の始点から終点への成分 */
function components() {
  return vi
    .mocked(drawArrow)
    .mock.calls.map(([, x1, y1, x2, y2]) => [x2 - x1, y2 - y1]);
}

describe("力の分解の表示", () => {
  it("分力の矢印を足すと元の力になる", () => {
    state.forceMag = 4;
    state.forceAngle = 30;

    drawXYScene(recorderP5());

    const [fx, fy, f] = components();
    expect(fx[1]).toBe(0);
    expect(fy[0]).toBe(0);
    expect(fx[0] + fy[0]).toBeCloseTo(f[0]);
    expect(fx[1] + fy[1]).toBeCloseTo(f[1]);
    expect(Math.hypot(f[0], f[1])).toBeCloseTo(4 * 50);
  });

  it("下向きの成分は負の値で表示する", () => {
    state.forceMag = 2;
    state.forceAngle = 270;

    const p = recorderP5();
    drawXYScene(p);

    const rows = vi.mocked(panel).mock.calls[0][1];
    expect(rows.map((r) => Number(r.value))).toEqual([2, -0, -2]);
    // 長さが0の分力はラベルを表示しない
    expect(p.texts()).toEqual(["F", "Fy"]);
  });

  it("両方の分力があれば、それぞれにラベルを表示する", () => {
    state.forceMag = 3;
    state.forceAngle = 135;
    const p = recorderP5();

    drawXYScene(p);

    expect(p.texts()).toEqual(["F", "Fx", "Fy"]);
  });
});
