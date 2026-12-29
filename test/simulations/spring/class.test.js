import { describe, it, expect } from "vitest";
import { Spring } from "../../../vite/simulations/spring/ts/class.js";

describe("Spring の設定値", () => {
  it.each(["", "0", "-1"])(
    "ばね定数と質量が '%s' の場合は初期値の1を使う",
    (value) => {
      const spring = new Spring(value, value, "1", "100", 1);

      expect(spring.konstant).toBe(1);
      expect(spring.weight).toBe(1);
    }
  );

  it("0に近い正の値はそのまま使う", () => {
    expect(new Spring("1", "0.01", "1", "100", 1).weight).toBe(0.01);
  });
});
