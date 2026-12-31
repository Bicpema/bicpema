import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  drawSimulation,
  handleMousePressed,
  handleMouseReleased
} from "../../../vite/simulations/archimedes-principle/ts/logic.js";
import { Cylinder } from "../../../vite/simulations/archimedes-principle/ts/cylinder.js";
import { state } from "../../../vite/simulations/archimedes-principle/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/buoyant-cylinder.js", () => ({
  drawBuoyantCylinder: vi.fn()
}));

/** @type {{ textContent: string }} */
let label;

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.clearAllMocks();
  label = { textContent: "" };
  vi.stubGlobal("document", { getElementById: () => label });
  state.tank = /** @type {any} */ ({
    draw: vi.fn(),
    drawWaterSurfaceLine: vi.fn()
  });
});

/** 矢印の鉛直成分（下向きが正） */
function verticalForces() {
  return vi.mocked(drawArrow).mock.calls.map(([, , y1, , y2]) => y2 - y1);
}

describe("円柱にはたらく力の表示", () => {
  it("半分沈んだ密度0.5の物体は、重力と浮力が同じ長さになる", () => {
    state.cylinder = new Cylinder(500, 225, 60, 100, 0.5);

    drawSimulation(recorderP5({ height: 562.5 }));

    const [gravity, buoyancy] = verticalForces();
    expect(gravity).toBeGreaterThan(0);
    expect(buoyancy).toBeCloseTo(-gravity);
    expect(label.textContent).toBe("水中体積比: 50%");
  });

  it("水面より上では浮力の矢印を描かない", () => {
    state.cylinder = new Cylinder(500, 100, 60, 100, 1);

    drawSimulation(recorderP5({ height: 562.5 }));

    expect(verticalForces()).toHaveLength(1);
    expect(label.textContent).toBe("水中体積比: 0%");
  });
});

describe("ドラッグ操作", () => {
  it("円柱をつかむと、水槽の範囲内でマウスに追従する", () => {
    state.cylinder = new Cylinder(500, 250, 60, 100, 1);
    const p = recorderP5({ height: 562.5, mouseX: 500, mouseY: 200 });

    handleMousePressed(p);
    expect(state.cylinder.dragging).toBe(true);
    p.mouseY = 2000;
    drawSimulation(p);
    expect(state.cylinder.cy).toBe(410);

    handleMouseReleased(p);
    expect(state.cylinder.dragging).toBe(false);
    expect(p.argsOf("loop")).toHaveLength(1);
  });

  it("円柱の外を押してもつかまない", () => {
    state.cylinder = new Cylinder(500, 250, 60, 100, 1);

    handleMousePressed(recorderP5({ height: 562.5, mouseX: 10, mouseY: 10 }));

    expect(state.cylinder.dragging).toBe(false);
  });
});
