import { describe, it, expect, beforeEach } from "vitest";
import { onMousePressed } from "../../../vite/simulations/refraction/ts/element-function.js";
import { state } from "../../../vite/simulations/refraction/ts/state.js";

const s = /** @type {any} */ (state);
// リモコンは幅200px・高さ100px、キャンバスは1200x800とする
const REMOCON = { width: 200, height: 100 };
const BUTTONS = {
  rotateUp: [1180, 730],
  rotateDown: [1180, 770],
  n1Up: [180, 430],
  n1Down: [180, 470],
  n2Up: [180, 330],
  n2Down: [180, 370]
};

/**
 * リモコンのボタンを1回押す。
 * @param {keyof typeof BUTTONS} name - ボタン名
 */
function press(name) {
  const [mouseX, mouseY] = BUTTONS[name];
  onMousePressed(
    /** @type {any} */ ({
      width: 1200,
      height: 800,
      mouseX,
      mouseY,
      sin: Math.sin,
      cos: Math.cos,
      radians: (/** @type {number} */ degrees) => (degrees * Math.PI) / 180,
      dist: (
        /** @type {number} */ x1,
        /** @type {number} */ y1,
        /** @type {number} */ x2,
        /** @type {number} */ y2
      ) => Math.hypot(x2 - x1, y2 - y1)
    })
  );
}

beforeEach(() => {
  Object.assign(s, {
    rotateRemocon: REMOCON,
    nRemocon: REMOCON,
    lightRotateTheta: 0,
    n1: 1,
    n2: 1.5,
    n12: 1.5
  });
});

describe("リモコン操作", () => {
  it("逆方向に操作すると元の角度に戻る", () => {
    press("rotateUp");
    expect(state.lightRotateTheta).toBeCloseTo(0.1);
    press("rotateDown");
    expect(state.lightRotateTheta).toBeCloseTo(0);
  });

  it.each([
    ["rotateUp", 89.95, 90],
    ["rotateDown", -89.95, -90]
  ])("%s は角度の上下限で止まる", (name, start, limit) => {
    s.lightRotateTheta = start;
    press(/** @type {keyof typeof BUTTONS} */ (name));
    press(/** @type {keyof typeof BUTTONS} */ (name));
    expect(state.lightRotateTheta).toBe(limit);
  });

  it.each([
    ["n1Down", "n1"],
    ["n2Down", "n2"]
  ])("%s を続けても屈折率は0.1より小さくならない", (name, key) => {
    s[key] = 0.15;
    press(/** @type {keyof typeof BUTTONS} */ (name));
    press(/** @type {keyof typeof BUTTONS} */ (name));
    expect(s[key]).toBe(0.1);
  });

  it("屈折率を増やせる", () => {
    press("n1Up");
    press("n2Up");
    expect(state.n1).toBeCloseTo(1.1);
    expect(state.n2).toBeCloseTo(1.6);
  });
});
