import { describe, it, expect } from "vitest";
import { Ball } from "../../../vite/simulations/pendulum-wave/ts/class.js";
import { state } from "../../../vite/simulations/pendulum-wave/ts/state.js";

const p = /** @type {any} */ ({ width: 1000, sin: Math.sin, cos: Math.cos });

describe("Ball.move", () => {
  it("時刻0ではおもりが支点の真下から長さ分の位置にある", () => {
    state.count = 0;
    const ball = new Ball(300, 0.5);
    ball.move(p);

    expect(ball.posx).toBeCloseTo(500);
    expect(ball.posy).toBeGreaterThanOrEqual(300);
  });

  it("時間が経っても支点からの距離は変わらない", () => {
    const ball = new Ball(300, 0.5);
    state.count = 0;
    ball.move(p);
    const pivotY = ball.posy - 300;
    state.count = 37;
    ball.move(p);

    expect(Math.hypot(ball.posx - 500, ball.posy - pivotY)).toBeCloseTo(300);
  });
});
