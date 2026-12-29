import { describe, it, expect, beforeEach } from "vitest";
import {
  onDecelerationButtonClick,
  onAccelerationButtonClick
} from "../../../vite/simulations/wave-machine/ts/element-function.js";
import { state } from "../../../vite/simulations/wave-machine/ts/state.js";

beforeEach(() => {
  state.speed = 1;
});

describe("速さの増減", () => {
  it("減速を続けても0より小さくならない", () => {
    onDecelerationButtonClick();
    onDecelerationButtonClick();
    expect(state.speed).toBe(0);
  });

  it("加速は1ずつ増える", () => {
    onAccelerationButtonClick();
    expect(state.speed).toBe(2);
  });
});
