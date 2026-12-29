import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onSlopeAngleChange,
  onMassChange
} from "../../../vite/simulations/slope-force-decomposition/ts/element-function.js";
import { state } from "../../../vite/simulations/slope-force-decomposition/ts/state.js";

const s = /** @type {any} */ (state);

beforeEach(() => {
  s.slopeAngleInput = { value: () => "45" };
  s.slopeAngleValue = { html: vi.fn() };
  s.massInput = { value: () => "20" };
  s.massValue = { html: vi.fn() };
});

describe("onSlopeAngleChange / onMassChange", () => {
  it("角度を状態と表示に反映する", () => {
    onSlopeAngleChange();
    expect(state.slopeAngle).toBe(45);
    expect(s.slopeAngleValue.html).toHaveBeenCalledWith("45°");
  });

  it("質量を状態と表示に反映する", () => {
    onMassChange();
    expect(state.mass).toBe(20);
    expect(s.massValue.html).toHaveBeenCalledWith("20 kg");
  });
});
