import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawSimulation } from "../../../vite/simulations/three-force-equilibrium/ts/logic.js";
import {
  state,
  INIT_ANCHOR_A,
  INIT_ANCHOR_B,
  INIT_RING,
  PANEL_DIVIDER_X
} from "../../../vite/simulations/three-force-equilibrium/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/angle-arc.js", () => ({
  drawAngleArc: vi.fn()
}));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  vi.mocked(drawArrow).mockClear();
  state.anchorA = { ...INIT_ANCHOR_A };
  state.anchorB = { ...INIT_ANCHOR_B };
  state.ring = { ...INIT_RING };
  state.weight = 20;
  state.dragging = null;
});

/** 右パネルの力の三角形を構成する矢印（始点と終点） */
function triangleArrows() {
  return vi
    .mocked(drawArrow)
    .mock.calls.map(([, x1, y1, x2, y2]) => ({ x1, y1, x2, y2 }))
    .filter((a) => a.x1 > PANEL_DIVIDER_X)
    .slice(-3);
}

describe("つり合いが成立する配置の表示", () => {
  it("力のベクトル図は閉じた三角形になる", () => {
    drawSimulation(recorderP5());

    const [w, t1, t2] = triangleArrows();
    expect([w.x2, w.y2]).toEqual([t1.x1, t1.y1]);
    expect([t1.x2, t1.y2]).toEqual([t2.x1, t2.y1]);
    expect(t2.x2).toBeCloseTo(w.x1);
    expect(t2.y2).toBeCloseTo(w.y1);
    // 重力の辺は鉛直下向き
    expect(w.x2).toBeCloseTo(w.x1);
    expect(w.y2).toBeGreaterThan(w.y1);
  });

  it("張力と重さの値を表示する", () => {
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toContain("W = 20 N");
    expect(p.texts()).toContain(`T1 = ${state.T1.toFixed(1)} N`);
    expect(p.texts()).toContain(`T2 = ${state.T2.toFixed(1)} N`);
    expect(p.texts()).toContain("ΣF = 0（力のつり合い）");
  });

  it("鉛直からの糸の角度を表示する", () => {
    state.ring = { x: 200, y: 190 };
    state.anchorA = { x: 100, y: 90 };
    state.anchorB = { x: 300, y: 90 };
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toContain("θ1 = 45.0°");
    expect(p.texts()).toContain("θ2 = 45.0°");
  });
});

describe("つり合いが成立しない配置の表示", () => {
  it("警告を表示し、張力の値は表示しない", () => {
    state.ring = { x: 265, y: 40 };
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toContain("この配置ではつり合いが成立しません");
    expect(p.texts()).toContain("つり合いの状態ではありません");
    expect(
      p.texts().some((/** @type {string} */ t) => t.startsWith("T1 = "))
    ).toBe(false);
  });
});

describe("カーソル", () => {
  it.each([
    ["リングの上", { mouseX: INIT_RING.x, mouseY: INIT_RING.y }, "grab"],
    ["何もない場所", { mouseX: 10, mouseY: 500 }, "default"]
  ])("%sでは %s になる", (_name, mouse, cursor) => {
    const p = recorderP5(mouse);

    drawSimulation(p);

    expect(p.argsOf("cursor")).toEqual([[cursor]]);
  });
});
