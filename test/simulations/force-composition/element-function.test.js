import { describe, it, expect, beforeEach } from "vitest";
import {
  tryStartDrag,
  applyDrag
} from "../../../vite/simulations/force-composition/ts/element-function.js";
import { state } from "../../../vite/simulations/force-composition/ts/state.js";

beforeEach(() => {
  Object.assign(state, {
    f1TipX: 150,
    f1TipY: -100,
    f2TipX: -50,
    f2TipY: -100,
    dragging: null
  });
});

describe("tryStartDrag / applyDrag", () => {
  it("先端の近くからドラッグすると、その力だけが格子に沿って動く", () => {
    tryStartDrag(655, 183);
    applyDrag(712, 330);
    expect(state.dragging).toBe("f1");
    expect([state.f1TipX, state.f1TipY]).toEqual([200, 50]);
    expect([state.f2TipX, state.f2TipY]).toEqual([-50, -100]);
  });

  it("先端から離れた位置ではドラッグを開始しない", () => {
    tryStartDrag(500, 281);
    applyDrag(700, 300);
    expect(state.dragging).toBeNull();
    expect(state.f1TipX).toBe(150);
  });

  it("大きさが0になる位置へは動かさない", () => {
    tryStartDrag(650, 181);
    applyDrag(505, 285);
    expect([state.f1TipX, state.f1TipY]).toEqual([150, -100]);
  });

  it("キャンバスの外へドラッグしても先端はキャンバス内に残る", () => {
    tryStartDrag(650, 181);
    applyDrag(5000, -5000);
    expect([state.f1TipX, state.f1TipY]).toEqual([500, -250]);
  });
});
