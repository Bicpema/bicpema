import { describe, it, expect, beforeEach } from "vitest";
import { animateCycle } from "../../../vite/simulations/heat-engine/ts/logic.js";
import { STAGE_DURATION_FRAMES } from "../../../vite/simulations/heat-engine/ts/constants.js";
import { state } from "../../../vite/simulations/heat-engine/ts/state.js";

const p = /** @type {any} */ ({
  constrain: (
    /** @type {number} */ value,
    /** @type {number} */ min,
    /** @type {number} */ max
  ) => Math.max(min, Math.min(max, value))
});

/** 1段階分（切り替わりのフレームを含む）だけ進める */
function advance() {
  for (let i = 0; i <= STAGE_DURATION_FRAMES; i++) animateCycle(p);
}

beforeEach(() => {
  Object.assign(state, { stage: 0, t: 0, isPlaying: true, weightOn: true });
});

describe("animateCycle", () => {
  it("4つの段階を順に進み、おもりの有無を切り替えて最初に戻る", () => {
    const history = [0, 1, 2, 3].map(() => {
      advance();
      return [state.stage, state.weightOn];
    });

    expect(history).toEqual([
      [1, true],
      [2, false],
      [3, false],
      [0, true]
    ]);
  });

  it("一時停止中は時間が進まない", () => {
    state.isPlaying = false;
    advance();

    expect([state.stage, state.t]).toEqual([0, 0]);
  });
});
