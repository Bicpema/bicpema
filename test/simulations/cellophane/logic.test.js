import { describe, it, expect } from "vitest";
import { drawSimulation } from "../../../vite/simulations/cellophane/ts/logic.js";
import { state } from "../../../vite/simulations/cellophane/ts/state.js";
import {
  POLARIZER_SIZE,
  POLARIZER_Z
} from "../../../vite/simulations/cellophane/ts/constants.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

describe("偏光板とセロハン", () => {
  it.each([0, 1, 5])("2枚の偏光板の間に、セロハンを%i枚重ねて描く", (count) => {
    state.cellophaneCountSlider = element(String(count));
    const p = recorderP5();

    drawSimulation(p);

    const boxes = p.argsOf("box");
    expect(
      boxes.filter((/** @type {number[]} */ b) => b[2] === 2)
    ).toHaveLength(count);
    expect(
      boxes.filter((/** @type {number[]} */ b) => b[0] === POLARIZER_SIZE)
    ).toHaveLength(2);
    expect(p.argsOf("translate")).toContainEqual([0, 0, POLARIZER_Z]);
    expect(p.argsOf("translate")).toContainEqual([0, 0, -POLARIZER_Z]);
  });
});
