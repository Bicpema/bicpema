import { expect, it } from "vitest";
import { clampInput } from "../../../vite/simulations/water-flow-model/ts/element-function.js";

it.each([
  ["25", 25],
  ["10", 10],
  ["50", 50],
  ["9", 10],
  ["51", 50],
  ["", 20],
  ["abc", 20]
])("入力「%s」は%dになる", (value, expected) => {
  expect(clampInput(value, { min: 10, max: 50 }, 20)).toBe(expected);
});
