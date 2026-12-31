import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawSimulation } from "../../../vite/simulations/standing-wave/ts/logic.js";
import { state } from "../../../vite/simulations/standing-wave/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/grid.js", () => ({ drawGrid: vi.fn() }));

beforeEach(() => {
  Object.assign(state, {
    t: 0,
    wavelength: 200,
    A: 40,
    k: (2 * Math.PI) / 200,
    omega: 0.1,
    v: 3,
    running: false,
    margin: 20,
    innerW: 400,
    innerH: 200,
    rightFront: 0,
    leftFront: 400
  });
});

/**
 * 右向き・左向き・定在波の順に、描いた頂点を返す。
 * @param {any} p - p5のモック
 */
function waves(p) {
  /** @type {number[][][]} */
  const shapes = [];
  for (const [name, args] of p.calls) {
    if (name === "beginShape") shapes.push([]);
    if (name === "vertex") shapes[shapes.length - 1].push(args);
  }
  return shapes;
}

describe("2つの波の重ね合わせ", () => {
  it("定在波は右向きの波と左向きの波の和になり、反射端は節になる", () => {
    Object.assign(state, { t: 37, rightFront: 400, leftFront: 0 });
    const p = recorderP5();

    drawSimulation(p);

    const [right, left, sum] = waves(p);
    // 左向きの波は先端より右側だけ描くため、x=0を含まない
    for (const [x, y] of sum.slice(1)) {
      const yr = right[x][1] - 100;
      const yl = left[x - 1][1] - 100;
      expect(y - 100).toBeCloseTo(yr + yl);
    }
    expect(sum[399][1]).toBeCloseTo(100, -1);
  });

  it("2つの波が出会う前は定在波を描かない", () => {
    Object.assign(state, { rightFront: 100, leftFront: 300 });
    const p = recorderP5();

    drawSimulation(p);

    const [right, left, sum] = waves(p);
    expect(right).toHaveLength(100);
    expect(left).toHaveLength(99);
    expect(sum).toHaveLength(0);
  });

  it("再生中は波の先端が両側から進む", () => {
    state.running = true;

    drawSimulation(recorderP5());

    expect(state.t).toBe(3);
    expect(state.rightFront).toBe(9);
    expect(state.leftFront).toBe(391);
  });
});
