import { describe, expect, it } from "vitest";
import {
  INITIAL_VIEW,
  projectPoint,
  rotateView
} from "../../../vite/simulations/water-flow-model/ts/view.js";

describe("projectPoint", () => {
  it("正面から水平に見ると、奥行きは画面に影響しない", () => {
    const view = { pitch: 0, yaw: 0 };
    expect(projectPoint({ x: 3, y: 4, z: 100 }, view)).toEqual({ x: 3, y: 4 });
  });

  it("見下ろすと、手前の点ほど画面の下に見える", () => {
    const view = { pitch: 0.5, yaw: 0 };
    const near = projectPoint({ x: 0, y: 0, z: 10 }, view);
    const far = projectPoint({ x: 0, y: 0, z: -10 }, view);
    expect(near.y).toBeGreaterThan(far.y);
  });

  it("真上から見ると、高さは画面に影響しない", () => {
    const { x, y } = projectPoint(
      { x: 3, y: 100, z: 4 },
      { pitch: Math.PI / 2, yaw: 0 }
    );
    expect(x).toBeCloseTo(3);
    expect(y).toBeCloseTo(4);
  });

  it("左右に90度回すと、手前の点が右に見える", () => {
    const { x } = projectPoint(
      { x: 0, y: 0, z: 10 },
      { pitch: 0, yaw: Math.PI / 2 }
    );
    expect(x).toBeCloseTo(10);
  });

  it("同じ高低差は、奥行きが違っても同じ長さに見える", () => {
    const height = (/** @type {number} */ z) =>
      projectPoint({ x: 0, y: 50, z }, INITIAL_VIEW).y -
      projectPoint({ x: 0, y: 0, z }, INITIAL_VIEW).y;
    expect(height(100)).toBeCloseTo(height(-100));
  });
});

describe("rotateView", () => {
  it("横のドラッグで左右に、縦のドラッグで上下に向きが変わる", () => {
    const view = rotateView(INITIAL_VIEW, 10, 20);
    expect(view.yaw).toBeGreaterThan(INITIAL_VIEW.yaw);
    expect(view.pitch).toBeGreaterThan(INITIAL_VIEW.pitch);
    expect(rotateView(INITIAL_VIEW, 0, 0)).toEqual(INITIAL_VIEW);
  });

  it("大きくドラッグしても、真上・真下・真横からは見えない", () => {
    for (const distance of [-1e6, 1e6]) {
      const { pitch, yaw } = rotateView(INITIAL_VIEW, distance, distance);
      expect(pitch).toBeGreaterThan(0);
      expect(pitch).toBeLessThan(Math.PI / 2);
      expect(Math.abs(yaw)).toBeLessThan(Math.PI / 2);
    }
  });
});
