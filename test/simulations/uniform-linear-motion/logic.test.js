import { describe, it, expect } from "vitest";
import { drawScale } from "../../../vite/simulations/uniform-linear-motion/ts/logic.js";
import {
  PX_PER_DISTANCE_UNIT,
  SCALE_MINOR_TICK_INTERVAL
} from "../../../vite/simulations/uniform-linear-motion/ts/constants.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

describe("目盛り", () => {
  it("単位距離ごとに数値を付け、その間に補助目盛りを描く", () => {
    const p = recorderP5();

    drawScale(p, 0, 100, PX_PER_DISTANCE_UNIT * 3, 40);

    expect(
      p.argsOf("text").map((/** @type {any[]} */ a) => a.slice(0, 2))
    ).toEqual([0, 1, 2, 3].map((n) => [n, n * PX_PER_DISTANCE_UNIT]));
    expect(p.argsOf("line")).toHaveLength(
      (PX_PER_DISTANCE_UNIT * 3) / SCALE_MINOR_TICK_INTERVAL + 1
    );
  });
});
