import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { updateHookeGraph } from "../../../vite/simulations/elastic-force/ts/graph.js";
import { drawSimulation } from "../../../vite/simulations/elastic-force/ts/logic.js";
import { state } from "../../../vite/simulations/elastic-force/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("../../../vite/simulations/elastic-force/ts/graph.js", () => ({
  updateHookeGraph: vi.fn()
}));
vi.mock("@bicpema/lib/components/ground.js", () => ({ drawGround: vi.fn() }));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

/**
 * ばねの代わりのモック
 * @param {boolean} isDragging - ドラッグ中かどうか
 * @param {boolean} [isOver] - ポインターが端に重なっているか
 * @returns {any}
 */
function spring(isDragging, isOver = false) {
  return {
    isDragging,
    drag: vi.fn(),
    display: vi.fn(),
    isOverHandle: () => isOver
  };
}

beforeEach(() => {
  state.springs = [];
  state.wallImg = /** @type {any} */ ({});
});

describe("ばねの表示と操作", () => {
  it("ドラッグ中のばねだけを、仮想座標のマウス位置へ伸ばす", () => {
    const dragged = spring(true);
    const other = spring(false);
    state.springs = [dragged, other];
    const p = recorderP5({ width: 500, mouseX: 200 });

    drawSimulation(p);

    expect(dragged.drag.mock.calls[0][1]).toBe(400);
    expect(other.drag).not.toHaveBeenCalled();
    expect(other.display).toHaveBeenCalled();
    expect(updateHookeGraph).toHaveBeenCalled();
    expect(p.argsOf("cursor")).toEqual([["grab"]]);
  });

  it("端に重なっていなければ通常のカーソルにする", () => {
    state.springs = [spring(false)];
    state.wallImg = null;
    const p = recorderP5();

    drawSimulation(p);

    expect(p.argsOf("cursor")).toEqual([["default"]]);
  });
});
