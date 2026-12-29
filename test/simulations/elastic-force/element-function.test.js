import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onSpringConstantChange,
  onReset
} from "../../../vite/simulations/elastic-force/ts/element-function.js";
import { state } from "../../../vite/simulations/elastic-force/ts/state.js";

const s = /** @type {any} */ (state);

beforeEach(() => {
  s.springConstantInput = { value: () => "30" };
  s.springConstantDisplay = { html: vi.fn() };
  s.springs = [
    { updateK: vi.fn(), reset: vi.fn() },
    { updateK: vi.fn(), reset: vi.fn() }
  ];
});

describe("onSpringConstantChange / onReset", () => {
  it("ばね定数を全てのばねと表示に反映する", () => {
    onSpringConstantChange();
    for (const spring of s.springs) {
      expect(spring.updateK).toHaveBeenCalledWith(30);
    }
    expect(s.springConstantDisplay.html).toHaveBeenCalledWith("30 N/m");
  });

  it("全てのばねを自然長に戻す", () => {
    onReset();
    for (const spring of s.springs) {
      expect(spring.reset).toHaveBeenCalledOnce();
    }
  });
});
