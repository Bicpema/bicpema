import { describe, it, expect, beforeEach } from "vitest";
import { handleDrag } from "../../../vite/simulations/force-decomposition/ts/logic.js";
import { state } from "../../../vite/simulations/force-decomposition/ts/state.js";

const s = /** @type {any} */ (state);

/**
 * 仮想座標と同じ大きさのキャンバスで、指定位置にポインターがあるp5のモック
 * @param {number} mouseX - X座標
 * @param {number} mouseY - Y座標
 */
function pointer(mouseX, mouseY) {
  return /** @type {any} */ ({ width: 1000, mouseX, mouseY });
}

beforeEach(() => {
  Object.assign(s, { forceMag: 3, forceAngle: 0, isDragging: true });
});

describe("handleDrag", () => {
  it("力の大きさと向きを格子点から求める", () => {
    handleDrag(pointer(500, 81), 10);
    expect(state.forceMag).toBeCloseTo(4);
    expect(state.forceAngle).toBeCloseTo(90);
  });

  it("力の大きさは上限を超えない", () => {
    handleDrag(pointer(1500, 281), 10);
    expect(state.forceMag).toBe(10);
  });
});
