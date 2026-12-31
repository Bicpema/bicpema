import { describe, it, expect, beforeEach } from "vitest";
import {
  drawSimulation,
  resetSimulationState
} from "../../../vite/simulations/projectile-motion/ts/logic.js";
import { state } from "../../../vite/simulations/projectile-motion/ts/state.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

const s = /** @type {any} */ (state);

beforeEach(() => {
  Object.assign(s, {
    pg: null,
    count: 100,
    clickedCount: false,
    resetCount: true,
    speedButton1: element("30"),
    angleButton1: element("45"),
    weightButton1: element("2"),
    heightButton1: element("50"),
    konstantButton1: element("0"),
    speedButton2: element("500"),
    angleButton2: element("-10"),
    weightButton2: element(""),
    heightButton2: element("0"),
    konstantButton2: element("1")
  });
});

describe("リセット", () => {
  it("入力欄の値を許容範囲に補正して玉を作り直す", () => {
    const p = recorderP5();

    resetSimulationState(p);

    expect(state.count).toBe(0);
    expect(s.b1).toMatchObject({ speed: 30, theta: 45, weight: 2 });
    expect(s.b2).toMatchObject({ speed: 200, theta: 0, weight: 0.1 });
    expect(s.b1.posy0).toBeCloseTo(s.b2.posy0 - 50);
    expect(s.speedButton2.value()).toBe(200);
  });
});

describe("描画", () => {
  beforeEach(() => {
    resetSimulationState(recorderP5());
  });

  it("再生前は範囲内の入力値だけを玉に反映する", () => {
    s.speedButton1.value("60");
    s.angleButton1.value("120");
    s.weightButton1.value("5");
    s.konstantButton1.value("2");
    s.heightButton1.value("80");

    drawSimulation(recorderP5());

    expect(s.b1).toMatchObject({
      speed: 60,
      theta: 45,
      weight: 5,
      konstant: 2
    });
    expect(s.b2.posy0 - s.b1.posy0).toBeCloseTo(80);
  });

  it("再生中は時間を進めて軌跡を残し、入力欄の変更は反映しない", () => {
    state.clickedCount = true;
    s.speedButton1.value("60");

    drawSimulation(recorderP5());

    expect(state.count).toBe(10);
    expect(s.b1.speed).toBe(30);
    expect(s.b1.posx).toBeGreaterThan(s.b1.posx0);
    expect(s.pg.argsOf("ellipse")).toHaveLength(2);
  });
});
