import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawSimulation } from "../../../vite/simulations/tate-yoko-wave/ts/logic.js";
import { state } from "../../../vite/simulations/tate-yoko-wave/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/axes.js", () => ({ drawAxes: vi.fn() }));

const slider = { value: "24" };

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("document", { getElementById: () => slider });
  Object.assign(state, {
    particles: [{ x0: 100 }, { x0: 200 }, { x0: 300 }],
    A: 40,
    k: (2 * Math.PI) / 200,
    omega: 0.1,
    t: 0,
    running: false,
    focusIndex: 1,
    xStart: 100
  });
});

/** 注目する媒質の変位の矢印（始点から終点への成分） */
function arrows() {
  return vi
    .mocked(drawArrow)
    .mock.calls.map(([, x1, y1, x2, y2]) => [x2 - x1, y2 - y1]);
}

describe("縦波と横波の表示", () => {
  it("縦波の右向きの変位を、横波では上向きに表す", () => {
    state.t = 45;

    drawSimulation(recorderP5());

    const [[dx, zeroY], [zeroX, dy]] = arrows();
    expect(zeroY).toBe(0);
    expect(zeroX).toBe(0);
    expect(dx).not.toBe(0);
    expect(dy).toBeCloseTo(-dx);
  });

  it("横波の曲線は、各位置の縦波の変位を上下の向きにしたものになる", () => {
    state.t = 45;
    const p = recorderP5();

    drawSimulation(p);

    const [[dx]] = arrows();
    const vertex = p
      .argsOf("vertex")
      .find((/** @type {number[]} */ v) => v[0] === 200);
    expect(vertex[1]).toBeCloseTo(-dx);
  });

  it("波が届くまでは変位の矢印を描かない", () => {
    drawSimulation(recorderP5());

    expect(arrows()).toEqual([]);
  });

  it("速度スライダーの値をフレームレートにし、再生中は時刻を進める", () => {
    state.running = true;
    const p = recorderP5();

    drawSimulation(p);

    expect(p.argsOf("frameRate")).toEqual([[24]]);
    expect(state.t).toBe(1);
    expect(p.texts()).toEqual(["縦波", "横波"]);
  });
});
