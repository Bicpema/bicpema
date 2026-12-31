import { describe, it, expect } from "vitest";
import { describeFreeFall } from "../../../vite/simulations/free-fall/ts/description.js";

const base = {
  initialHeight: 50,
  height: 50,
  dragCoefficient: 0,
  velocity: 0,
  time: 0,
  isMoving: false
};

describe("describeFreeFall", () => {
  it("開始前は静止していることを伝える", () => {
    expect(describeFreeFall(base)).toContain("静止しています");
  });

  it("落下中は測定値を含めない", () => {
    const text = describeFreeFall({ ...base, isMoving: true, time: 1 });
    expect(text).toContain("落下中");
    expect(text).not.toContain("経過時間");
  });

  it("一時停止中と到達後は測定値を含める", () => {
    const paused = { ...base, height: 45, velocity: 9.8, time: 1 };
    expect(describeFreeFall(paused)).toContain("一時停止");
    expect(describeFreeFall(paused)).toContain("速さは9.80m/s");
    expect(describeFreeFall({ ...paused, height: 0 })).toContain("到達");
  });
});
