import { describe, it, expect, vi } from "vitest";
import { drawSimulation } from "../../../vite/simulations/pendulum-wave/ts/logic.js";
import { state } from "../../../vite/simulations/pendulum-wave/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

describe("振り子の一覧", () => {
  it("全ての振り子を動かして表示し、経過秒数を表示する", () => {
    const balls = [0, 1].map(
      () => /** @type {any} */ ({ move: vi.fn(), display: vi.fn() })
    );
    state.balls = balls;
    state.count = 89;
    const p = recorderP5();

    drawSimulation(p);

    for (const ball of balls) {
      expect(ball.move).toHaveBeenCalledOnce();
      expect(ball.display).toHaveBeenCalledOnce();
    }
    expect(state.count).toBe(90);
    expect(p.texts()[0]).toMatch(/^\d+\.\d{2}s$/);
  });
});
